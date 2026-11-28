'use server'

import { prisma } from '@/lib/prisma/client'
import { revalidatePath, revalidateTag } from 'next/cache'
import type { QuestionContentJson } from '@/components/shared/question-bank-client'
import { getUsedLevelTestQuestions } from '@/lib/questions/usage-tracker'
import { logActivity } from '@/lib/activity-log'
import { ACTIVITY_ACTIONS } from '@/lib/constants/activity-actions'
import { getCurrentUser } from '@/lib/auth'
import { notifyStudentsOfAssignment } from '@/lib/push/send'

async function getAuthedTeacher() {
  const user = await getCurrentUser()
  if (!user || user.role !== 'TEACHER' || !user.academyId) return null
  return user
}

export type TestFormInput = {
  title: string
  type: 'LEVEL_TEST' | 'UNIT_TEST' | 'PRACTICE'
  /** 영역 카테고리 (null/undefined = 전체 영역) */
  domain?: 'GRAMMAR' | 'VOCABULARY' | 'READING' | 'WRITING' | 'LISTENING' | null
  classId?: string
  timeLimitMin?: number
  instructions?: string
  questionIds: string[]
  isAdaptive?: boolean
  adaptiveConfig?: {
    questionsPerDomain: number
    startLevel: number
    writingQuestions: number
  }
  // 단원 테스트 전용 (승급 조건 2 연동)
  targetLevel?: number       // 이 테스트의 대상 레벨 (1~10)
  unitName?: string          // 단원명 (예: "Unit 3: 관계대명사")
  learningObjectives?: string // 학습 목표
}

export type QuestionRowMin = {
  id: string
  domain: 'GRAMMAR' | 'VOCABULARY' | 'READING' | 'WRITING' | 'LISTENING'
  cefrLevel: string | null
  difficulty: number
  contentJson: QuestionContentJson
  subCategory: string | null
}

export type AutoConfig = {
  domain: 'GRAMMAR' | 'VOCABULARY' | 'READING' | 'WRITING' | 'LISTENING'
  cefrLevel?: string
  count: number
}

// 테스트 임시저장 (DRAFT)
export async function saveTestDraft(
  input: TestFormInput,
): Promise<{ error?: string; id?: string }> {
  const user = await getAuthedTeacher()
  if (!user) return { error: '권한이 없습니다.' }
  if (!input.title.trim()) return { error: '제목을 입력해 주세요.' }

  try {
    const test = await prisma.test.create({
      data: {
        academyId: user.academyId!,
        title: input.title.trim(),
        type: input.type,
        domain: input.domain ?? null,
        status: 'DRAFT',
        classId: input.classId || null,
        timeLimitMin: input.timeLimitMin || null,
        instructions: input.instructions || null,
        questionOrder: input.questionIds,
        totalScore: input.questionIds.length || 0,
        createdBy: user.id,
        isActive: true,
        isAdaptive: input.isAdaptive ?? false,
        adaptiveConfig: input.adaptiveConfig ?? undefined,
        targetLevel: input.targetLevel ?? null,
        unitName: input.unitName || null,
        learningObjectives: input.learningObjectives || null,
      },
    })
    revalidateTag(`teacher-${user.id}-tests`)
    revalidateTag(`teacher-${user.id}-dashboard`)
    revalidatePath('/teacher/tests')
    return { id: test.id }
  } catch (e) {
    console.error(e)
    return { error: '저장에 실패했습니다.' }
  }
}

// 테스트 생성 + 즉시 배포
export async function createAndDeployTest(
  input: TestFormInput,
  studentIds: string[],
): Promise<{ error?: string; id?: string }> {
  const user = await getAuthedTeacher()
  if (!user) return { error: '권한이 없습니다.' }
  if (!input.title.trim()) return { error: '제목을 입력해 주세요.' }
  if (studentIds.length === 0) return { error: '배포할 학생을 선택해 주세요.' }

  try {
    const students = await prisma.student.findMany({
      where: { id: { in: studentIds }, status: 'ACTIVE', user: { academyId: user.academyId } },
      select: { id: true, userId: true },
    })

    const testTitle = input.title.trim()

    const test = await prisma.$transaction(async (tx) => {
      const created = await tx.test.create({
        data: {
          academyId: user.academyId!,
          title: testTitle,
          type: input.type,
          domain: input.domain ?? null,
          status: 'PUBLISHED',
          classId: input.classId || null,
          timeLimitMin: input.timeLimitMin || null,
          instructions: input.instructions || null,
          questionOrder: input.questionIds,
          totalScore: input.questionIds.length || 0,
          createdBy: user.id,
          isActive: true,
          isAdaptive: input.isAdaptive ?? false,
          adaptiveConfig: input.adaptiveConfig ?? undefined,
          targetLevel: input.targetLevel ?? null,
          unitName: input.unitName || null,
          learningObjectives: input.learningObjectives || null,
        },
      })

      for (const student of students) {
        await tx.testSession.create({
          data: {
            testId: created.id,
            studentId: student.id,
            status: 'NOT_STARTED',
            timeLimitMin: input.timeLimitMin || null,
          },
        })
        await tx.notification.create({
          data: {
            userId: student.userId,
            academyId: user.academyId!,
            type: 'INFO',
            title: '새 테스트가 배포되었습니다',
            message: `"${testTitle}" 테스트에 응시해 주세요.`,
          },
        })
      }

      return created
    })

    revalidateTag(`teacher-${user.id}-tests`)
    revalidateTag(`teacher-${user.id}-dashboard`)
    revalidatePath('/teacher/tests')
    await logActivity({
      userId: user.id,
      role: 'TEACHER',
      academyId: user.academyId,
      action: ACTIVITY_ACTIONS.TEST_DEPLOY,
      metadata: { testId: test.id, type: input.type, studentCount: students.length },
    })
    await notifyStudentsOfAssignment({
      academyId: user.academyId!,
      studentIds: students.map((s) => s.id),
      title: '새 테스트가 배포되었어요',
      body: `"${testTitle}" 테스트에 응시해 주세요.`,
      link: '/student/tests',
    })
    return { id: test.id }
  } catch (e) {
    console.error(e)
    return { error: '배포에 실패했습니다.' }
  }
}

// 기존 DRAFT 테스트 배포
export async function deployExistingTest(
  testId: string,
  studentIds: string[],
): Promise<{ error?: string }> {
  const user = await getAuthedTeacher()
  if (!user) return { error: '권한이 없습니다.' }
  if (studentIds.length === 0) return { error: '배포할 학생을 선택해 주세요.' }

  const test = await prisma.test.findUnique({
    where: { id: testId },
    select: { id: true, title: true, createdBy: true, academyId: true, timeLimitMin: true },
  })
  if (!test || test.createdBy !== user.id || test.academyId !== user.academyId) {
    return { error: '권한이 없습니다.' }
  }

  try {
    const students = await prisma.student.findMany({
      where: { id: { in: studentIds }, status: 'ACTIVE', user: { academyId: user.academyId } },
      select: { id: true, userId: true },
    })

    const newlyAssigned: string[] = []
    await prisma.$transaction(async (tx) => {
      await tx.test.update({ where: { id: testId }, data: { status: 'PUBLISHED' } })

      for (const student of students) {
        const existing = await tx.testSession.findFirst({
          where: { testId, studentId: student.id },
        })
        if (!existing) {
          newlyAssigned.push(student.id)
          await tx.testSession.create({
            data: {
              testId,
              studentId: student.id,
              status: 'NOT_STARTED',
              timeLimitMin: test.timeLimitMin,
            },
          })
          await tx.notification.create({
            data: {
              userId: student.userId,
              academyId: user.academyId!,
              type: 'INFO',
              title: '새 테스트가 배포되었습니다',
              message: `"${test.title}" 테스트에 응시해 주세요.`,
            },
          })
        }
      }
    })

    revalidateTag(`teacher-${user.id}-tests`)
    revalidateTag(`teacher-${user.id}-dashboard`)
    revalidatePath('/teacher/tests')
    await logActivity({
      userId: user.id,
      role: 'TEACHER',
      academyId: user.academyId,
      action: ACTIVITY_ACTIONS.TEST_DEPLOY,
      metadata: { testId, studentCount: students.length },
    })
    await notifyStudentsOfAssignment({
      academyId: user.academyId!,
      studentIds: newlyAssigned,
      title: '새 테스트가 배포되었어요',
      body: `"${test.title}" 테스트에 응시해 주세요.`,
      link: '/student/tests',
    })
    return {}
  } catch (e) {
    console.error(e)
    return { error: '배포에 실패했습니다.' }
  }
}

// 배포 모달용 학급+학생 목록 조회
export async function getStudentsForDeploy(): Promise<{
  classes: Array<{ id: string; name: string; students: Array<{ id: string; name: string }> }>
  error?: string
}> {
  const user = await getAuthedTeacher()
  if (!user) return { classes: [], error: '권한이 없습니다.' }

  const classes = await prisma.class.findMany({
    where: { academyId: user.academyId!, isActive: true },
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

  return {
    classes: classes.map((c) => ({
      id: c.id,
      name: c.name,
      students: c.students.map((s) => ({ id: s.id, name: s.user.name })),
    })),
  }
}

// 테스트 수정
export async function updateTest(
  testId: string,
  input: TestFormInput,
): Promise<{ error?: string }> {
  const user = await getAuthedTeacher()
  if (!user) return { error: '권한이 없습니다.' }
  if (!input.title.trim()) return { error: '제목을 입력해 주세요.' }

  const test = await prisma.test.findUnique({
    where: { id: testId },
    select: { createdBy: true, academyId: true },
  })
  if (!test || test.createdBy !== user.id || test.academyId !== user.academyId) {
    return { error: '권한이 없습니다.' }
  }

  try {
    await prisma.test.update({
      where: { id: testId },
      data: {
        title: input.title.trim(),
        type: input.type,
        domain: input.domain ?? null,
        classId: input.classId || null,
        timeLimitMin: input.timeLimitMin || null,
        instructions: input.instructions || null,
        questionOrder: input.questionIds,
        totalScore: input.questionIds.length || 0,
        targetLevel: input.targetLevel ?? null,
        unitName: input.unitName || null,
        learningObjectives: input.learningObjectives || null,
      },
    })
    revalidateTag(`teacher-${user.id}-tests`)
    revalidateTag(`teacher-${user.id}-dashboard`)
    revalidatePath('/teacher/tests')
    return {}
  } catch (e) {
    console.error(e)
    return { error: '수정에 실패했습니다.' }
  }
}

// 테스트 삭제
export async function deleteTest(testId: string): Promise<{ error?: string }> {
  const user = await getAuthedTeacher()
  if (!user) return { error: '권한이 없습니다.' }

  const test = await prisma.test.findUnique({
    where: { id: testId },
    select: { createdBy: true, academyId: true },
  })
  if (!test || test.createdBy !== user.id || test.academyId !== user.academyId) {
    return { error: '권한이 없습니다.' }
  }

  try {
    await prisma.$transaction(async (tx) => {
      const sessions = await tx.testSession.findMany({
        where: { testId },
        select: { id: true },
      })
      const sessionIds = sessions.map((s) => s.id)
      if (sessionIds.length > 0) {
        await tx.questionResponse.deleteMany({
          where: { sessionId: { in: sessionIds } },
        })
        await tx.testSession.deleteMany({ where: { testId } })
      }
      await tx.test.delete({ where: { id: testId } })
    })
    revalidateTag(`teacher-${user.id}-tests`)
    revalidateTag(`teacher-${user.id}-dashboard`)
    revalidatePath('/teacher/tests')
    return {}
  } catch (e) {
    console.error(e)
    return { error: '삭제에 실패했습니다.' }
  }
}

// 테스트 편집용 데이터 조회
export async function getTestForEdit(testId: string): Promise<{
  test?: {
    id: string
    title: string
    type: 'LEVEL_TEST' | 'UNIT_TEST' | 'PRACTICE'
    domain: 'GRAMMAR' | 'VOCABULARY' | 'READING' | 'WRITING' | 'LISTENING' | null
    status: 'DRAFT' | 'PUBLISHED'
    classId: string | null
    timeLimitMin: number | null
    instructions: string | null
    questionOrder: string[]
    deployedSessions: Array<{ studentId: string; status: string }>
  }
  error?: string
}> {
  const user = await getAuthedTeacher()
  if (!user) return { error: '권한이 없습니다.' }

  const test = await prisma.test.findUnique({
    where: { id: testId },
    select: {
      id: true,
      title: true,
      type: true,
      domain: true,
      status: true,
      classId: true,
      timeLimitMin: true,
      instructions: true,
      questionOrder: true,
      createdBy: true,
      academyId: true,
      testSessions: {
        select: { studentId: true, status: true },
      },
    },
  })

  if (!test || test.createdBy !== user.id || test.academyId !== user.academyId) {
    return { error: '테스트를 찾을 수 없습니다.' }
  }

  return {
    test: {
      id: test.id,
      title: test.title,
      type: test.type as 'LEVEL_TEST' | 'UNIT_TEST' | 'PRACTICE',
      domain: test.domain,
      status: test.status as 'DRAFT' | 'PUBLISHED',
      classId: test.classId,
      timeLimitMin: test.timeLimitMin,
      instructions: test.instructions,
      questionOrder: test.questionOrder as string[],
      deployedSessions: test.testSessions.map((s) => ({
        studentId: s.studentId,
        status: s.status,
      })),
    },
  }
}

// 배포 학생 수정 (추가/제거)
export async function updateDeployedStudents(
  testId: string,
  newStudentIds: string[],
): Promise<{ error?: string }> {
  const user = await getAuthedTeacher()
  if (!user) return { error: '권한이 없습니다.' }

  const test = await prisma.test.findUnique({
    where: { id: testId },
    select: {
      id: true,
      title: true,
      createdBy: true,
      academyId: true,
      timeLimitMin: true,
      status: true,
    },
  })
  if (!test || test.createdBy !== user.id || test.academyId !== user.academyId) {
    return { error: '권한이 없습니다.' }
  }

  try {
    const existingSessions = await prisma.testSession.findMany({
      where: { testId },
      select: { id: true, studentId: true, status: true },
    })

    const existingStudentIds = new Set(existingSessions.map((s) => s.studentId))
    const newStudentIdSet = new Set(newStudentIds)

    // 새로 추가할 학생 (기존 세션 없는 경우만)
    const toAddIds = newStudentIds.filter((id) => !existingStudentIds.has(id))

    // NOT_STARTED 상태이고 새 목록에 없는 세션 제거
    const toRemoveSessions = existingSessions.filter(
      (s) => s.status === 'NOT_STARTED' && !newStudentIdSet.has(s.studentId),
    )

    const toAddStudents = await prisma.student.findMany({
      where: { id: { in: toAddIds }, status: 'ACTIVE', user: { academyId: user.academyId } },
      select: { id: true, userId: true },
    })

    await prisma.$transaction(async (tx) => {
      // DRAFT → PUBLISHED 전환 (학생 추가 시)
      if (test.status === 'DRAFT' && newStudentIds.length > 0) {
        await tx.test.update({ where: { id: testId }, data: { status: 'PUBLISHED' } })
      }

      // NOT_STARTED 세션 제거
      if (toRemoveSessions.length > 0) {
        await tx.testSession.deleteMany({
          where: { id: { in: toRemoveSessions.map((s) => s.id) } },
        })
      }

      // 새 세션 생성 + 알림 발송
      for (const student of toAddStudents) {
        await tx.testSession.create({
          data: {
            testId,
            studentId: student.id,
            status: 'NOT_STARTED',
            timeLimitMin: test.timeLimitMin,
          },
        })
        await tx.notification.create({
          data: {
            userId: student.userId,
            academyId: user.academyId!,
            type: 'INFO',
            title: '새 테스트가 배포되었습니다',
            message: `"${test.title}" 테스트에 응시해 주세요.`,
          },
        })
      }
    })

    revalidateTag(`teacher-${user.id}-tests`)
    revalidateTag(`teacher-${user.id}-dashboard`)
    revalidatePath('/teacher/tests')
    await notifyStudentsOfAssignment({
      academyId: user.academyId!,
      studentIds: toAddStudents.map((s) => s.id),
      title: '새 테스트가 배포되었어요',
      body: `"${test.title}" 테스트에 응시해 주세요.`,
      link: '/student/tests',
    })
    return {}
  } catch (e) {
    console.error(e)
    return { error: '배포 학생 수정에 실패했습니다.' }
  }
}

// 자동 문제 선택
export async function getAutoQuestions(
  configs: AutoConfig[],
  testType?: 'LEVEL_TEST' | 'UNIT_TEST' | 'PRACTICE',
): Promise<{ questions: QuestionRowMin[]; error?: string }> {
  const user = await getAuthedTeacher()
  if (!user) return { questions: [], error: '권한이 없습니다.' }

  // 레벨 테스트: 최근 1년 이내 이 학원에서 사용된 문제 ID 조회
  const levelTestExcludeIds =
    testType === 'LEVEL_TEST' ? await getUsedLevelTestQuestions(user.academyId!) : []

  const results: QuestionRowMin[] = []
  const sessionUsedIds = new Set<string>()

  const selectFields = {
    id: true,
    domain: true,
    cefrLevel: true,
    difficulty: true,
    contentJson: true,
    subCategory: true,
  } as const

  for (const config of configs) {
    if (config.count <= 0) continue

    const excludeIds = [...Array.from(sessionUsedIds), ...levelTestExcludeIds]

    // 1차: 공용 풀 + 학원 문제, 품질 높은 것 우선
    let questions = await prisma.question.findMany({
      where: {
        OR: [{ academyId: null }, { academyId: user.academyId! }],
        domain: config.domain,
        isActive: true,
        ...(config.cefrLevel ? { cefrLevel: config.cefrLevel } : {}),
        ...(excludeIds.length > 0 ? { NOT: { id: { in: excludeIds } } } : {}),
      },
      take: config.count * 3,
      select: selectFields,
      orderBy: [{ qualityScore: 'desc' }, { usageCount: 'asc' }],
    })

    // 2차: 레벨 테스트이고 문제 부족 시 1년 이상 된 문제도 허용
    if (testType === 'LEVEL_TEST' && questions.length < config.count) {
      const recentExcludeIds = Array.from(sessionUsedIds)
      questions = await prisma.question.findMany({
        where: {
          OR: [{ academyId: null }, { academyId: user.academyId! }],
          domain: config.domain,
          isActive: true,
          ...(config.cefrLevel ? { cefrLevel: config.cefrLevel } : {}),
          ...(recentExcludeIds.length > 0
            ? { NOT: { id: { in: recentExcludeIds } } }
            : {}),
        },
        take: config.count * 3,
        select: selectFields,
        orderBy: [{ qualityScore: 'desc' }, { usageCount: 'asc' }],
      })
    }

    // 3차: 인접 난이도까지 확장 (cefrLevel 조건 완화)
    if (questions.length < config.count) {
      const recentExcludeIds = Array.from(sessionUsedIds)
      const additional = await prisma.question.findMany({
        where: {
          OR: [{ academyId: null }, { academyId: user.academyId! }],
          domain: config.domain,
          isActive: true,
          ...(recentExcludeIds.length > 0
            ? { NOT: { id: { in: recentExcludeIds } } }
            : {}),
        },
        take: (config.count - questions.length) * 3,
        select: selectFields,
        orderBy: [{ qualityScore: 'desc' }, { usageCount: 'asc' }],
      })
      const existingIds = new Set(questions.map((q) => q.id))
      questions = [...questions, ...additional.filter((q) => !existingIds.has(q.id))]
    }

    const shuffled = questions.sort(() => Math.random() - 0.5).slice(0, config.count)
    for (const q of shuffled) {
      sessionUsedIds.add(q.id)
      results.push({
        id: q.id,
        domain: q.domain,
        cefrLevel: q.cefrLevel,
        difficulty: q.difficulty,
        contentJson: q.contentJson as QuestionContentJson,
        subCategory: q.subCategory,
      })
    }
  }

  return { questions: results }
}

// 테스트 미리보기용 전체 문제 조회
export type TestPreviewData = {
  id: string
  title: string
  type: 'LEVEL_TEST' | 'UNIT_TEST' | 'PRACTICE'
  timeLimitMin: number | null
  instructions: string | null
  academyName: string
  creatorName: string
  createdAt: string
  questions: Array<{
    id: string
    no: number
    domain: string
    cefrLevel: string | null
    difficulty: number
    subCategory: string | null
    contentJson: QuestionContentJson
  }>
}

export async function getTestForPreview(testId: string): Promise<{ data?: TestPreviewData; error?: string }> {
  try {
    const user = await getAuthedTeacher()
    if (!user) return { error: '권한이 없습니다.' }

    const test = await prisma.test.findUnique({
      where: { id: testId },
      select: {
        id: true,
        title: true,
        type: true,
        timeLimitMin: true,
        instructions: true,
        questionOrder: true,
        createdBy: true,
        academyId: true,
        createdAt: true,
        creator: { select: { name: true } },
        academy: { select: { businessName: true } },
      },
    })

    if (!test || test.academyId !== user.academyId) {
      return { error: '테스트를 찾을 수 없습니다.' }
    }

    const questionIds = test.questionOrder as string[]
    if (questionIds.length === 0) {
      return {
        data: {
          id: test.id,
          title: test.title,
          type: test.type as 'LEVEL_TEST' | 'UNIT_TEST' | 'PRACTICE',
          timeLimitMin: test.timeLimitMin,
          instructions: test.instructions,
          academyName: test.academy.businessName ?? '',
          creatorName: test.creator.name ?? '',
          createdAt: test.createdAt.toISOString(),
          questions: [],
        },
      }
    }

    const rawQuestions = await prisma.question.findMany({
      where: {
        id: { in: questionIds },
        OR: [{ academyId: null }, { academyId: user.academyId! }],
      },
      select: {
        id: true,
        domain: true,
        cefrLevel: true,
        difficulty: true,
        subCategory: true,
        contentJson: true,
      },
    })

    const qMap = new Map(rawQuestions.map((q) => [q.id, q]))
    const ordered = questionIds
      .map((id, idx) => {
        const q = qMap.get(id)
        if (!q) return null
        return {
          id: q.id,
          no: idx + 1,
          domain: q.domain,
          cefrLevel: q.cefrLevel,
          difficulty: q.difficulty,
          subCategory: q.subCategory,
          contentJson: q.contentJson as QuestionContentJson,
        }
      })
      .filter((q): q is NonNullable<typeof q> => q !== null)

    return {
      data: {
        id: test.id,
        title: test.title,
        type: test.type as 'LEVEL_TEST' | 'UNIT_TEST' | 'PRACTICE',
        timeLimitMin: test.timeLimitMin,
        instructions: test.instructions,
        academyName: test.academy.businessName ?? '',
        creatorName: test.creator.name ?? '',
        createdAt: test.createdAt.toISOString(),
        questions: ordered,
      },
    }
  } catch (e) {
    console.error('[getTestForPreview]', e)
    return { error: '미리보기를 불러오는 데 실패했습니다.' }
  }
}

// 문제 상세 내용 조회 (공용 + 학원 문제 모두)
export async function getTestQuestionDetail(id: string): Promise<QuestionContentJson | null> {
  const user = await getAuthedTeacher()
  if (!user) return null

  const q = await prisma.question.findFirst({
    where: {
      id,
      OR: [{ academyId: null }, { academyId: user.academyId! }],
      isActive: true,
    },
    select: { contentJson: true },
  })
  return (q?.contentJson as QuestionContentJson) ?? null
}
