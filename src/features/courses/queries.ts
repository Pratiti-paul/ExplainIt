import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  buildCourseOrderBy,
  buildPublishedCourseWhere,
  COURSE_PAGE_SIZE,
  hasActiveCourseFilters,
  mapCourseDetailRecord,
  mapCourseSummaryRecord,
  type RawCourseDetailRecord,
  type RawCourseSummaryRecord,
} from "./course-query";
import type {
  CourseCatalogResult,
  CourseDetail,
  CourseQueryParams,
} from "./types";

const COURSE_SUMMARY_SELECT = {
  id: true,
  slug: true,
  title: true,
  shortDescription: true,
  category: true,
  difficulty: true,
  thumbnail: true,
  estimatedDuration: true,
  createdAt: true,
  instructor: {
    select: {
      name: true,
      username: true,
      image: true,
    },
  },
  modules: {
    select: {
      _count: {
        select: {
          lessons: {
            where: { isPublished: true },
          },
        },
      },
    },
  },
} satisfies Prisma.CourseSelect;

const COURSE_DETAIL_SELECT = {
  id: true,
  slug: true,
  title: true,
  shortDescription: true,
  description: true,
  category: true,
  difficulty: true,
  thumbnail: true,
  estimatedDuration: true,
  instructorId: true,
  createdAt: true,
  instructor: {
    select: {
      name: true,
      username: true,
      image: true,
    },
  },
  modules: {
    orderBy: { position: "asc" },
    select: {
      id: true,
      title: true,
      description: true,
      position: true,
      lessons: {
        where: { isPublished: true },
        orderBy: { position: "asc" },
        select: {
          id: true,
          title: true,
          description: true,
          lessonType: true,
          durationMinutes: true,
          position: true,
        },
      },
    },
  },
} satisfies Prisma.CourseSelect;

/**
 * Fetches paginated published courses from Neon PostgreSQL with zero N+1 queries.
 * Draft/unpublished courses (`isPublished = false`) are never returned.
 */
export async function getPublishedCourses(
  params: CourseQueryParams,
): Promise<CourseCatalogResult> {
  const where = buildPublishedCourseWhere(params) as Prisma.CourseWhereInput;
  const orderBy = buildCourseOrderBy(params.sort);
  const skip = (params.page - 1) * COURSE_PAGE_SIZE;
  const shouldLoadFeatured =
    params.page === 1 && !hasActiveCourseFilters(params);

  try {
    const [publishedTotalCount, filteredTotalCount, rows, featuredRow] =
      await Promise.all([
        prisma.course.count({ where: { isPublished: true } }),
        prisma.course.count({ where }),
        prisma.course.findMany({
          where,
          orderBy,
          skip,
          take: COURSE_PAGE_SIZE,
          select: COURSE_SUMMARY_SELECT,
        }),
        shouldLoadFeatured
          ? prisma.course.findFirst({
              where: { isPublished: true },
              orderBy: [{ createdAt: "desc" }, { title: "asc" }],
              select: COURSE_SUMMARY_SELECT,
            })
          : Promise.resolve(null),
      ]);

    const totalPages = Math.max(1, Math.ceil(filteredTotalCount / COURSE_PAGE_SIZE));
    const safeCurrentPage = Math.min(params.page, totalPages);

    return {
      courses: rows.map((row) =>
        mapCourseSummaryRecord(row as RawCourseSummaryRecord),
      ),
      featuredCourse: featuredRow
        ? mapCourseSummaryRecord(featuredRow as RawCourseSummaryRecord)
        : null,
      totalCount: filteredTotalCount,
      publishedTotalCount,
      totalPages,
      currentPage: safeCurrentPage,
      pageSize: COURSE_PAGE_SIZE,
      hasLoadError: false,
    };
  } catch (error) {
    console.error("[courses-discovery-load]", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return {
      courses: [],
      featuredCourse: null,
      totalCount: 0,
      publishedTotalCount: 0,
      totalPages: 1,
      currentPage: 1,
      pageSize: COURSE_PAGE_SIZE,
      hasLoadError: true,
    };
  }
}

/**
 * Fetches a single published course by unique slug with ordered modules and
 * published lessons. Returns null for unknown or unpublished courses.
 */
export async function getPublishedCourseBySlug(
  slug: string,
): Promise<CourseDetail | null> {
  const normalized = slug.trim();
  if (!normalized) return null;

  const row = await prisma.course.findFirst({
    where: {
      slug: normalized,
      isPublished: true,
    },
    select: COURSE_DETAIL_SELECT,
  });

  if (!row) return null;
  return mapCourseDetailRecord(row as RawCourseDetailRecord);
}
