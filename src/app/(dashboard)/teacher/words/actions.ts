'use server'

import { randomUUID } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { prisma } from '@/lib/prisma/client'
import { mapOxfordCefrToWegoupLevel } from '@/lib/words/cefr-mapping'
import type { WordTestMode } from '@/generated/prisma'
import { ExamCategory } from '@/generated/prisma'
import { getCurrentUser } from '@/lib/auth'
import { logActivity } from '@/lib/activity-log'
import { ACTIVITY_ACTIONS } from '@/lib/constants/activity-actions'
import { getActiveStudentIdsOfClasses, notifyStudentsOfAssignment, notifyStudentsOfWordTests } from '@/lib/push/send'

async function getAuthedTeacher() {
  const user = await getCurrentUser()
  if (!user || user.role !== 'TEACHER' || !user.academyId) return null
  return user
}

// ─── 단어 시험 생성 ─────────────────────────────────────────────────────────────

const CreateWordTestSchema = z.object({
  setId: z.string().uuid(),
  title: z.string().min(1).max(100),
  mode: z.enum(['EN_TO_KO', 'KO_TO_EN', 'SPELL', 'MIXED']),
  timePerQuestion: z.coerce.number().int().min(1).max(60),
  numQuestions: z.coerce.number().int().min(5).max(100),
  passingScore: z.coerce.number().int().min(1).max(100),
  startsAt: z.string().optional(),
  endsAt: z.string().optional(),
  classIds: z.array(z.string().uuid()).optional(),
  studentIds: z.array(z.string().uuid()).optional(),
})

export type CreateWordTestInput = z.infer<typeof CreateWordTestSchema>

export async function createWordTestAssignment(input: CreateWordTestInput): Promise<{ error?: string; id?: string }> {
  const teacher = await getAuthedTeacher()
  if (!teacher) return { error: '인증이 필요합니다.' }

  const parsed = CreateWordTestSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.errors[0]?.message ?? '입력 오류' }

  const { setId, title, mode, timePerQuestion, numQuestions, passingScore, startsAt, endsAt, classIds, studentIds } =
    parsed.data

  // 세트가 접근 가능한지 확인
  const wordSet = await prisma.wordSet.findFirst({
    where: {
      id: setId,
      OR: [{ academyId: teacher.academyId }, { isPublic: true }, { ownerId: teacher.id }],
    },
    select: { id: true, _count: { select: { items: true } } },
  })
  if (!wordSet) return { error: '단어 세트를 찾을 수 없습니다.' }
  if (wordSet._count.items < numQuestions) {
    return { error: `단어 세트에 문항 수(${numQuestions})보다 단어가 부족합니다.` }
  }

  const assignment = await prisma.wordTestAssignment.create({
    data: {
      teacherId: teacher.id,
      academyId: teacher.academyId!,
      setId,
      title,
      mode: mode as WordTestMode,
      timePerQuestion,
      numQuestions,
      passingScore,
      startsAt: startsAt ? new Date(startsAt) : null,
      endsAt: endsAt ? new Date(endsAt) : null,
      classAssignments:
        classIds && classIds.length > 0
          ? { create: classIds.map((classId) => ({ classId })) }
          : undefined,
      studentAssignments:
        studentIds && studentIds.length > 0
          ? { create: studentIds.map((studentId) => ({ studentId })) }
          : undefined,
    },
  })

  await logActivity({
    userId: teacher.id,
    role: 'TEACHER',
    academyId: teacher.academyId,
    action: ACTIVITY_ACTIONS.WORD_TEST_ASSIGN,
    metadata: { assignmentId: assignment.id, setId, mode },
  })

  const classStudentIds = await getActiveStudentIdsOfClasses(classIds ?? [])
  await notifyStudentsOfAssignment({
    academyId: teacher.academyId!,
    studentIds: Array.from(new Set([...(studentIds ?? []), ...classStudentIds])),
    title: '새 단어 시험이 배포되었어요',
    body: `"${title}" 단어 시험에 응시해 주세요.`,
    link: `/student/words/test/${assignment.id}`,
  })

  revalidatePath(`/teacher/words/sets/${setId}`)
  return { id: assignment.id }
}

// ─── 출제한 단어 시험 목록 ──────────────────────────────────────────────────────

export async function getTeacherWordTestAssignments() {
  const teacher = await getAuthedTeacher()
  if (!teacher) return []

  return prisma.wordTestAssignment.findMany({
    where: { teacherId: teacher.id },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      title: true,
      mode: true,
      timePerQuestion: true,
      numQuestions: true,
      passingScore: true,
      startsAt: true,
      endsAt: true,
      createdAt: true,
      wordSet: { select: { id: true, title: true } },
      _count: { select: { attempts: true, studentAssignments: true, classAssignments: true } },
    },
  })
}

// ─── 단어 시험 수정 ─────────────────────────────────────────────────────────────

const UpdateWordTestSchema = z.object({
  title: z.string().min(1).max(100),
  mode: z.enum(['EN_TO_KO', 'KO_TO_EN', 'SPELL', 'MIXED']),
  timePerQuestion: z.coerce.number().int().min(1).max(60),
  numQuestions: z.coerce.number().int().min(5).max(100),
  passingScore: z.coerce.number().int().min(1).max(100),
  startsAt: z.string().optional(),
  endsAt: z.string().optional(),
  classIds: z.array(z.string().uuid()).optional(),
  studentIds: z.array(z.string().uuid()).optional(),
})

export type UpdateWordTestInput = z.infer<typeof UpdateWordTestSchema>

export async function updateWordTestAssignment(
  id: string,
  input: UpdateWordTestInput,
): Promise<{ error?: string }> {
  const teacher = await getAuthedTeacher()
  if (!teacher) return { error: '인증이 필요합니다.' }

  const parsed = UpdateWordTestSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.errors[0]?.message ?? '입력 오류' }

  const { title, mode, timePerQuestion, numQuestions, passingScore, startsAt, endsAt, classIds, studentIds } =
    parsed.data

  const existing = await prisma.wordTestAssignment.findFirst({
    where: { id, teacherId: teacher.id },
    select: { id: true, setId: true, wordSet: { select: { _count: { select: { items: true } } } } },
  })
  if (!existing) return { error: '시험을 찾을 수 없습니다.' }
  if (existing.wordSet._count.items < numQuestions) {
    return { error: `단어 세트에 문항 수(${numQuestions})보다 단어가 부족합니다.` }
  }

  await prisma.$transaction([
    prisma.wordTestClassAssignment.deleteMany({ where: { assignmentId: id } }),
    prisma.wordTestStudentAssignment.deleteMany({ where: { assignmentId: id } }),
    prisma.wordTestAssignment.update({
      where: { id },
      data: {
        title,
        mode: mode as WordTestMode,
        timePerQuestion,
        numQuestions,
        passingScore,
        startsAt: startsAt ? new Date(startsAt) : null,
        endsAt: endsAt ? new Date(endsAt) : null,
        classAssignments:
          classIds && classIds.length > 0
            ? { create: classIds.map((classId) => ({ classId })) }
            : undefined,
        studentAssignments:
          studentIds && studentIds.length > 0
            ? { create: studentIds.map((studentId) => ({ studentId })) }
            : undefined,
      },
    }),
  ])

  revalidatePath(`/teacher/words/sets/${existing.setId}`)
  revalidatePath('/teacher/words/tests')
  return {}
}

// ─── 단어 시험 삭제 ─────────────────────────────────────────────────────────────

export async function deleteWordTestAssignment(id: string): Promise<{ error?: string }> {
  const teacher = await getAuthedTeacher()
  if (!teacher) return { error: '인증이 필요합니다.' }

  const existing = await prisma.wordTestAssignment.findFirst({
    where: { id, teacherId: teacher.id },
    select: { id: true, setId: true },
  })
  if (!existing) return { error: '시험을 찾을 수 없습니다.' }

  await prisma.wordTestAssignment.delete({ where: { id } })

  revalidatePath(`/teacher/words/sets/${existing.setId}`)
  revalidatePath('/teacher/words/tests')
  return {}
}

// ─── 학원 반 목록 ────────────────────────────────────────────────────────────────

export async function getClassesForTeacher() {
  const teacher = await getAuthedTeacher()
  if (!teacher) return []

  const classes = await prisma.class.findMany({
    where: { academyId: teacher.academyId!, isActive: true },
    orderBy: { name: 'asc' },
    select: {
      id: true,
      name: true,
      students: {
        where: { status: 'ACTIVE' },
        orderBy: { user: { name: 'asc' } },
        select: { id: true, user: { select: { name: true } } },
      },
    },
  })

  return classes.map((c) => ({
    id: c.id,
    name: c.name,
    students: c.students.map((s) => ({ id: s.id, name: s.user.name })),
  }))
}

// ─── 단어 검색 (세트빌더용) ─────────────────────────────────────────────────────

const SearchWordsSchema = z.object({
  query: z.string().max(80).default(''),
  oxfordCefr: z.enum(['A1', 'A2', 'B1', 'B2', 'C1', '']).optional(),
  examCategories: z.array(z.nativeEnum(ExamCategory)).default([]),
  page: z.coerce.number().int().min(1).default(1),
})

export type WordSearchResult = {
  id: string
  term: string
  meaning: string | null
  partOfSpeech: string | null
  cefrLevel: number
  oxfordCefr: string | null
  examCategories: string[]
}

export async function searchWords(
  input: z.infer<typeof SearchWordsSchema>,
): Promise<{ words: WordSearchResult[]; total: number }> {
  const teacher = await getAuthedTeacher()
  if (!teacher) return { words: [], total: 0 }

  const { query, oxfordCefr, examCategories, page } = SearchWordsSchema.parse(input)
  const PAGE_SIZE = 20
  const skip = (page - 1) * PAGE_SIZE

  const where = {
    // 공용 사전 + 우리 학원이 AI 플래시카드로 만든 전용 단어
    AND: [{ OR: [{ academyId: null }, { academyId: teacher.academyId }] }],
    ...(query
      ? {
          OR: [
            { term: { contains: query, mode: 'insensitive' as const } },
            { meaning: { contains: query, mode: 'insensitive' as const } },
          ],
        }
      : {}),
    ...(oxfordCefr ? { oxfordCefr: oxfordCefr as 'A1' | 'A2' | 'B1' | 'B2' | 'C1' } : {}),
    ...(examCategories.length > 0
      ? { examCategories: { some: { category: { in: examCategories } } } }
      : {}),
  }

  const [words, total] = await Promise.all([
    prisma.word.findMany({
      where,
      select: {
        id: true,
        term: true,
        meaning: true,
        partOfSpeech: true,
        cefrLevel: true,
        oxfordCefr: true,
        examCategories: { select: { category: true } },
      },
      orderBy: [{ cefrLevel: 'asc' }, { term: 'asc' }],
      skip,
      take: PAGE_SIZE,
    }),
    prisma.word.count({ where }),
  ])

  return {
    words: words.map((w) => ({
      ...w,
      examCategories: w.examCategories.map((c) => c.category),
    })),
    total,
  }
}

// ─── 자동 생성: 사용 가능한 단어 수 ─────────────────────────────────────────────

const OXFORD_CEFR_VALUES = ['A1', 'A2', 'B1', 'B2', 'C1'] as const
type OxfordCefrValue = (typeof OXFORD_CEFR_VALUES)[number]

/**
 * 위고업 단계(1~10) → Oxford CEFR(A1~C1) 매핑.
 * Level 1·2 → A1, 3·4 → A2, 5·6 → B1, 7·8 → B2, 9·10 → C1
 * (단어 DB의 cefrLevel ↔ oxfordCefr 대응: A1=L2, A2=L4, B1=L6, B2=L8, C1=L10)
 */
function levelToOxfordCefr(level: number): OxfordCefrValue {
  const idx = Math.min(5, Math.max(1, Math.ceil(level / 2)))
  return OXFORD_CEFR_VALUES[idx - 1]
}

/** 세트 이름에 붙일 생성 날짜 접미사, 예: "(2026-09-05)" */
function setCreationDateSuffix(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `(${y}-${m}-${day})`
}

const CountAvailableSchema = z.object({
  cefrLevels: z.array(z.enum(OXFORD_CEFR_VALUES)).default([]),
  excludeWordIds: z.array(z.string().uuid()).default([]),
  examCategories: z.array(z.nativeEnum(ExamCategory)).default([]),
})

/** 선택한 레벨 + 이미 추가한 단어 제외 시 남은 단어 수 (경고 표시용) */
export async function getAvailableWordCount(
  input: z.infer<typeof CountAvailableSchema>,
): Promise<number> {
  const teacher = await getAuthedTeacher()
  if (!teacher) return 0

  const parsed = CountAvailableSchema.safeParse(input)
  if (!parsed.success) return 0
  const { cefrLevels, excludeWordIds, examCategories } = parsed.data

  return prisma.word.count({
    where: buildAutoWhere(cefrLevels, excludeWordIds, examCategories),
  })
}

function buildAutoWhere(
  cefrLevels: OxfordCefrValue[],
  excludeWordIds: string[],
  examCategories: ExamCategory[] = [],
) {
  return {
    // 자동 생성은 공용 사전 단어만
    academyId: null,
    ...(cefrLevels.length > 0 ? { oxfordCefr: { in: cefrLevels } } : {}),
    ...(excludeWordIds.length > 0 ? { id: { notIn: excludeWordIds } } : {}),
    ...(examCategories.length > 0
      ? { examCategories: { some: { category: { in: examCategories } } } }
      : {}),
  }
}

// ─── 교사 세트 생성 ──────────────────────────────────────────────────────────────

const TestAssignmentOptionsSchema = z.object({
  title: z.string().min(1, '시험 제목을 입력하세요.').max(100),
  mode: z.enum(['EN_TO_KO', 'KO_TO_EN', 'SPELL', 'MIXED']),
  timePerQuestion: z.coerce.number().int().min(1).max(60),
  numQuestions: z.coerce.number().int().min(5).max(100),
  passingScore: z.coerce.number().int().min(1).max(100),
  startsAt: z.string().optional(),
  endsAt: z.string().optional(),
  classIds: z.array(z.string().uuid()).optional(),
  studentIds: z.array(z.string().uuid()).min(1, '시험을 배정할 학생을 한 명 이상 선택하세요.'),
})

const CreateTeacherSetSchema = z.object({
  title: z.string().min(1, '세트 이름을 입력하세요.').max(100),
  description: z.string().max(300).optional(),
  cefrLevel: z.coerce.number().int().min(1).max(10),
  wordIds: z
    .array(z.string().uuid())
    .min(1, '단어를 1개 이상 추가하세요.')
    .max(1000, '한 세트에는 단어를 최대 1,000개까지 담을 수 있습니다.'),
  assignedStudentIds: z.array(z.string().uuid()).default([]),
  testAssignment: TestAssignmentOptionsSchema.optional(),
})

export async function createTeacherWordSet(
  input: z.infer<typeof CreateTeacherSetSchema>,
): Promise<{ error?: string; setId?: string }> {
  const teacher = await getAuthedTeacher()
  if (!teacher) return { error: '인증이 필요합니다.' }

  const parsed = CreateTeacherSetSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.errors[0]?.message ?? '입력 오류' }

  const { title, description, cefrLevel, wordIds, assignedStudentIds, testAssignment } = parsed.data

  // 중복 wordId 제거 + 순서 보존
  const uniqueWordIds = wordIds.filter((id, idx) => wordIds.indexOf(id) === idx)

  if (testAssignment && testAssignment.numQuestions > uniqueWordIds.length) {
    return { error: `시험 문항 수(${testAssignment.numQuestions})가 세트 단어 수(${uniqueWordIds.length})보다 많습니다.` }
  }

  const dateSuffix = setCreationDateSuffix()

  const { set, assignmentId } = await prisma.$transaction(async (tx) => {
    const set = await tx.wordSet.create({
      data: {
        title: `${title} ${dateSuffix}`,
        description: description ?? null,
        cefrLevel,
        isPublic: false,
        source: 'TEACHER',
        ownerId: teacher.id,
        academyId: teacher.academyId!,
      },
    })
    await tx.wordSetItem.createMany({
      data: uniqueWordIds.map((wordId, i) => ({ setId: set.id, wordId, order: i })),
    })

    if (assignedStudentIds.length > 0) {
      await tx.wordSetAssignment.createMany({
        data: assignedStudentIds.map((studentId) => ({ setId: set.id, studentId })),
        skipDuplicates: true,
      })
    }

    let assignmentId: string | undefined
    if (testAssignment) {
      const assignment = await tx.wordTestAssignment.create({
        data: {
          teacherId: teacher.id,
          academyId: teacher.academyId!,
          setId: set.id,
          title: `${testAssignment.title} ${dateSuffix}`,
          mode: testAssignment.mode as WordTestMode,
          timePerQuestion: testAssignment.timePerQuestion,
          numQuestions: testAssignment.numQuestions,
          passingScore: testAssignment.passingScore,
          startsAt: testAssignment.startsAt ? new Date(testAssignment.startsAt) : null,
          endsAt: testAssignment.endsAt ? new Date(testAssignment.endsAt) : null,
          classAssignments:
            testAssignment.classIds && testAssignment.classIds.length > 0
              ? { create: testAssignment.classIds.map((classId) => ({ classId })) }
              : undefined,
          studentAssignments: { create: testAssignment.studentIds.map((studentId) => ({ studentId })) },
        },
      })
      assignmentId = assignment.id
    }

    return { set, assignmentId }
  })

  await Promise.all([
    logActivity({
      userId: teacher.id,
      role: 'TEACHER',
      academyId: teacher.academyId,
      action: ACTIVITY_ACTIONS.WORD_SET_CREATE,
      metadata: { setId: set.id, wordCount: uniqueWordIds.length, studentCount: assignedStudentIds.length },
    }),
    ...(assignmentId
      ? [
          logActivity({
            userId: teacher.id,
            role: 'TEACHER',
            academyId: teacher.academyId,
            action: ACTIVITY_ACTIONS.WORD_TEST_ASSIGN,
            metadata: { assignmentId, setId: set.id, mode: testAssignment?.mode },
          }),
        ]
      : []),
  ])

  if (assignmentId && testAssignment) {
    await notifyStudentsOfWordTests({
      academyId: teacher.academyId!,
      studentIds: testAssignment.studentIds,
      classIds: testAssignment.classIds,
      tests: [{ id: assignmentId, title: `${testAssignment.title} ${dateSuffix}` }],
    })
  }

  revalidatePath('/teacher/words')
  if (assignmentId) {
    redirect(`/teacher/words/sets/${set.id}/test/${assignmentId}/results`)
  }
  redirect(`/teacher/words/sets/${set.id}`)
}

// ─── 자동 생성: 일자별 세트 일괄 생성 ────────────────────────────────────────────

const AutoCreateDailySetsSchema = z.object({
  titleBase: z.string().min(1, '세트 이름을 입력하세요.').max(80),
  description: z.string().max(300).optional(),
  cefrLevel: z.coerce.number().int().min(1).max(10),
  cefrLevels: z.array(z.enum(OXFORD_CEFR_VALUES)).default([]),
  examCategories: z.array(z.nativeEnum(ExamCategory)).default([]),
  perDay: z.coerce.number().int().min(1).max(200),
  totalDays: z.coerce.number().int().min(1).max(120),
  order: z.enum(['alphabetical', 'random']).default('random'),
  startDate: z.string().min(1, '학습 시작일을 선택하세요.'),
  excludeWeekends: z.boolean().default(false),
  assignedStudentIds: z.array(z.string().uuid()).default([]),
  testAssignment: TestAssignmentOptionsSchema.optional(),
})

/** startDate부터 실제 학습일(주말 제외 옵션 반영) 날짜를 count개 순서대로 생성 */
function buildLearningDates(startDate: string, count: number, excludeWeekends: boolean): string[] {
  const dates: string[] = []
  const cur = new Date(startDate + 'T00:00:00')
  while (dates.length < count) {
    const day = cur.getDay()
    if (!excludeWeekends || (day !== 0 && day !== 6)) {
      const y = cur.getFullYear()
      const m = String(cur.getMonth() + 1).padStart(2, '0')
      const d = String(cur.getDate()).padStart(2, '0')
      dates.push(`${y}-${m}-${d}`)
    }
    cur.setDate(cur.getDate() + 1)
  }
  return dates
}

/**
 * 기간 조건으로 "일자별" 단어 세트를 한 번에 생성한다.
 * 예) 하루 20개 × 7일 → "{이름} 1일차" ~ "{이름} 7일차" 7개 세트 (각 20개)
 * 단어가 부족하면 채울 수 있는 일자까지만 생성한다.
 */
export async function autoCreateDailySets(
  input: z.infer<typeof AutoCreateDailySetsSchema>,
): Promise<{ error?: string; createdSets?: number }> {
  const teacher = await getAuthedTeacher()
  if (!teacher) return { error: '인증이 필요합니다.' }

  const parsed = AutoCreateDailySetsSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.errors[0]?.message ?? '입력 오류' }

  const { titleBase, description, cefrLevel, cefrLevels, examCategories, perDay, totalDays, order, startDate, excludeWeekends, assignedStudentIds, testAssignment } =
    parsed.data

  // 레벨 칩을 선택하지 않았으면 세트의 위고업 단계에 맞춰 자동 보정
  const effectiveLevels = cefrLevels.length > 0 ? cefrLevels : [levelToOxfordCefr(cefrLevel)]

  const need = perDay * totalDays
  const where = buildAutoWhere(effectiveLevels, [], examCategories)

  // 필요한 만큼 단어 id 선택 (알파벳순 / 무작위)
  let wordIds: string[]
  if (order === 'random') {
    const ids = await prisma.word.findMany({ where, select: { id: true } })
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[ids[i], ids[j]] = [ids[j], ids[i]]
    }
    wordIds = ids.slice(0, need).map((r) => r.id)
  } else {
    const ids = await prisma.word.findMany({
      where,
      select: { id: true },
      orderBy: [{ cefrLevel: 'asc' }, { term: 'asc' }],
      take: need,
    })
    wordIds = ids.map((r) => r.id)
  }

  if (wordIds.length === 0) {
    return { error: '선택한 레벨에 사용할 수 있는 단어가 없습니다.' }
  }

  // 하루치(perDay)씩 묶기 — 최대 totalDays개, 단어가 있는 일자만 생성
  const chunks: string[][] = []
  for (let i = 0; i < wordIds.length && chunks.length < totalDays; i += perDay) {
    chunks.push(wordIds.slice(i, i + perDay))
  }

  const multiDay = chunks.length > 1

  // 세트 id를 미리 생성해 두고 createMany 2번으로 일괄 삽입
  // (일자 수가 많아도 트랜잭션이 길어지지 않도록 — interactive transaction 타임아웃 방지)
  const savedCefrLevel = mapOxfordCefrToWegoupLevel(effectiveLevels[0])
  const learningDates = buildLearningDates(startDate, chunks.length, excludeWeekends)
  const setsData = chunks.map((_, d) => ({
    id: randomUUID(),
    title: multiDay
      ? `${titleBase} (${learningDates[d]}) ${d + 1}일차`
      : `${titleBase} (${learningDates[d]})`,
    description: description ?? null,
    cefrLevel: savedCefrLevel,
    isPublic: false,
    source: 'TEACHER' as const,
    ownerId: teacher.id,
    academyId: teacher.academyId!,
  }))
  const itemsData = chunks.flatMap((chunk, d) =>
    chunk.map((wordId, i) => ({ setId: setsData[d].id, wordId, order: i })),
  )

  const dbOps = [
    prisma.wordSet.createMany({ data: setsData }),
    prisma.wordSetItem.createMany({ data: itemsData }),
  ]

  if (assignedStudentIds.length > 0) {
    const setAssignmentsData = setsData.flatMap((s) =>
      assignedStudentIds.map((studentId) => ({ setId: s.id, studentId })),
    )
    dbOps.push(prisma.wordSetAssignment.createMany({ data: setAssignmentsData, skipDuplicates: true }))
  }

  let wordTests: Array<{ id: string; title: string }> = []
  if (testAssignment) {
    const assignmentsData = chunks.map((chunk, d) => ({
      id: randomUUID(),
      teacherId: teacher.id,
      academyId: teacher.academyId!,
      setId: setsData[d].id,
      title: multiDay
        ? `${testAssignment.title} (${learningDates[d]}) ${d + 1}일차`
        : `${testAssignment.title} (${learningDates[d]})`,
      mode: testAssignment.mode as WordTestMode,
      timePerQuestion: testAssignment.timePerQuestion,
      numQuestions: Math.min(testAssignment.numQuestions, chunk.length),
      passingScore: testAssignment.passingScore,
      startsAt: testAssignment.startsAt ? new Date(testAssignment.startsAt) : null,
      endsAt: testAssignment.endsAt ? new Date(testAssignment.endsAt) : null,
    }))
    const studentAssignmentsData = assignmentsData.flatMap((a) =>
      testAssignment.studentIds.map((studentId) => ({ assignmentId: a.id, studentId })),
    )
    dbOps.push(prisma.wordTestAssignment.createMany({ data: assignmentsData }))
    dbOps.push(prisma.wordTestStudentAssignment.createMany({ data: studentAssignmentsData }))
    if (testAssignment.classIds && testAssignment.classIds.length > 0) {
      const classAssignmentsData = assignmentsData.flatMap((a) =>
        testAssignment.classIds!.map((classId) => ({ assignmentId: a.id, classId })),
      )
      dbOps.push(prisma.wordTestClassAssignment.createMany({ data: classAssignmentsData }))
    }
    wordTests = assignmentsData.map((a) => ({ id: a.id, title: a.title }))
  }

  await prisma.$transaction(dbOps)

  if (testAssignment && wordTests.length > 0) {
    await notifyStudentsOfWordTests({
      academyId: teacher.academyId!,
      studentIds: testAssignment.studentIds,
      classIds: testAssignment.classIds,
      tests: wordTests,
    })
  }

  await logActivity({
    userId: teacher.id,
    role: 'TEACHER',
    academyId: teacher.academyId,
    action: ACTIVITY_ACTIONS.WORD_SET_CREATE,
    metadata: { auto: true, setCount: setsData.length, perDay, withTest: !!testAssignment },
  })

  revalidatePath('/teacher/words')
  redirect('/teacher/words')
}

// ─── 세트 삭제 ──────────────────────────────────────────────────────────────────

export async function deleteTeacherWordSet(
  setId: string,
): Promise<{ error?: string }> {
  const teacher = await getAuthedTeacher()
  if (!teacher) return { error: '인증이 필요합니다.' }

  const wordSet = await prisma.wordSet.findFirst({
    where: { id: setId, academyId: teacher.academyId! },
    select: { id: true, source: true, ownerId: true, _count: { select: { wordTestAssignments: true } } },
  })
  if (!wordSet) return { error: '세트를 찾을 수 없습니다.' }
  if (wordSet.source === 'PUBLISHER') return { error: '시스템 기본 세트는 삭제할 수 없습니다.' }
  if (wordSet.ownerId !== teacher.id) return { error: '내가 만든 세트만 삭제할 수 있습니다.' }
  if (wordSet._count.wordTestAssignments > 0) {
    return { error: '이 세트로 출제한 시험이 있어 삭제할 수 없습니다. 출제한 시험을 먼저 삭제해주세요.' }
  }

  await prisma.$transaction([
    prisma.wordSetItem.deleteMany({ where: { setId } }),
    prisma.wordSet.delete({ where: { id: setId } }),
  ])

  revalidatePath('/teacher/words')
  return {}
}

// ─── 세트 일괄 삭제 ──────────────────────────────────────────────────────────────

const DeleteWordSetsSchema = z.object({
  setIds: z.array(z.string().uuid()).min(1, '삭제할 세트를 선택하세요.'),
})

export async function deleteTeacherWordSets(
  setIds: string[],
): Promise<{ error?: string; deletedCount?: number; skippedTitles?: string[] }> {
  const teacher = await getAuthedTeacher()
  if (!teacher) return { error: '인증이 필요합니다.' }

  const parsed = DeleteWordSetsSchema.safeParse({ setIds })
  if (!parsed.success) return { error: parsed.error.errors[0]?.message ?? '입력 오류' }

  const sets = await prisma.wordSet.findMany({
    where: {
      id: { in: parsed.data.setIds },
      academyId: teacher.academyId!,
      ownerId: teacher.id,
      source: { not: 'PUBLISHER' },
    },
    select: { id: true, title: true, _count: { select: { wordTestAssignments: true } } },
  })
  if (sets.length === 0) return { error: '삭제할 수 있는 세트가 없습니다.' }

  // 시험에 이미 출제된 세트는 삭제에서 제외 (FK 제약)
  const deletable = sets.filter((s) => s._count.wordTestAssignments === 0)
  const skippedTitles = sets.filter((s) => s._count.wordTestAssignments > 0).map((s) => s.title)

  if (deletable.length === 0) {
    return { error: '선택한 세트가 모두 시험에 출제되어 삭제할 수 없습니다.' }
  }

  const deletableIds = deletable.map((s) => s.id)
  await prisma.$transaction([
    prisma.wordSetItem.deleteMany({ where: { setId: { in: deletableIds } } }),
    prisma.wordSet.deleteMany({ where: { id: { in: deletableIds } } }),
  ])

  revalidatePath('/teacher/words')
  return { deletedCount: deletableIds.length, skippedTitles: skippedTitles.length > 0 ? skippedTitles : undefined }
}

// ─── 보충 세트 생성 (오답 단어만) ────────────────────────────────────────────────

export async function createSupplementarySet(
  assignmentId: string,
  studentId: string,
): Promise<{ error?: string; setId?: string }> {
  const teacher = await getAuthedTeacher()
  if (!teacher) return { error: '인증이 필요합니다.' }

  const attempt = await prisma.wordTestAttempt.findUnique({
    where: { assignmentId_studentId: { assignmentId, studentId } },
    select: { answers: true, assignment: { select: { title: true, setId: true } } },
  })
  if (!attempt) return { error: '응시 기록이 없습니다.' }

  const answers = attempt.answers as { wordId: string; isCorrect: boolean }[]
  const wrongWordIds = answers.filter((a) => !a.isCorrect).map((a) => a.wordId)
  if (wrongWordIds.length === 0) return { error: '오답이 없습니다.' }

  const newSet = await prisma.$transaction(async (tx) => {
    const set = await tx.wordSet.create({
      data: {
        title: `[보충] ${attempt.assignment.title}`,
        cefrLevel: 1,
        isPublic: false,
        source: 'AI_GENERATED',
        ownerId: teacher.id,
        academyId: teacher.academyId!,
      },
    })
    await tx.wordSetItem.createMany({
      data: wrongWordIds.map((wordId, i) => ({ setId: set.id, wordId, order: i })),
    })
    return set
  })

  revalidatePath(`/teacher/words/sets`)
  return { setId: newSet.id }
}
