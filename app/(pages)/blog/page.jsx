// app/(pages)/blog/page.jsx
"use client";
import { useCallback, useMemo } from "react";
import Chapter from "../../(core)/components/Chapter.jsx";
import { blogsArray } from "../../(core)/data/articles/index.js";
import { getFirstBlogImage } from "../../(core)/utils/blogImages.js";
import { Search } from "../../(core)/components/Search.jsx";
import {
  getBlogFacets,
  facetMatches,
  hasActiveFacets,
  sortCatalog,
  parseCatalogDate,
  searchCatalog,
} from "../../(core)/utils/catalogFilters.js";
import Link from "next/link";
import ViewToggle, {
  useCatalogueView,
} from "../../(core)/components/ViewToggle";
import useTranslation from "../../(core)/hooks/useTranslation.ts";
import useCurriculum from "../../(core)/hooks/useCurriculum.ts";
import useCatalogueFilter from "../../(core)/hooks/useCatalogueFilter.js";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus } from "@fortawesome/free-solid-svg-icons";

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function Blog() {
  const { t, meta } = useTranslation();
  const isCompleted = meta?.completed || false;
  const { curriculumId } = useCurriculum();

  const [filter, setFilter] = useCatalogueFilter();
  const [detailed, setDetailed] = useCatalogueView();

  const pinnedBlogs = blogsArray.filter((chap) => chap.isPinned);

  const isFiltering = hasActiveFacets(filter);

  // Level facets are stage ids of the reader's curriculum.
  const getFacets = useCallback(
    (blog) => getBlogFacets(blog, curriculumId),
    [curriculumId]
  );

  // The pinned ones have their own section, except in a search.
  const results = useMemo(() => {
    const pool = hasActiveFacets(filter)
      ? blogsArray
      : blogsArray.filter((blog) => !blog.isPinned);
    const matched = searchCatalog(pool, filter.text, { curriculumId, t });
    return sortCatalog(
      matched.filter((blog) => facetMatches(getFacets(blog), filter)),
      filter.sort,
      {
        getFacets,
        curriculumId,
        getName: (blog) => blog.name,
        getRecency: (blog) => parseCatalogDate(blog.date),
      }
    );
  }, [filter, curriculumId, getFacets, t]);

  const grid = (blogs) => (
    <div className={`card-grid ${detailed ? "card-grid--detailed" : ""}`}>
      {blogs.map((blog) => (
        <Chapter
          key={blog.slug}
          name={blog.name}
          desc={blog.desc}
          thumbnail={getFirstBlogImage(blog)}
          tags={blog.tags}
          slug={blog.slug}
          detailed={detailed}
          isABlog
        />
      ))}
    </div>
  );

  return (
    <main className={`catalogue ${isCompleted ? "notranslate" : ""}`.trim()}>
      <h1>{t("Articles")}</h1>
      <p className="catalogue__lead">
        {t(
          "Visual, interactive guides to the physics behind every simulation."
        )}
      </p>
      <Search
        dataset={blogsArray}
        getFacets={getFacets}
        filter={filter}
        onChange={setFilter}
        itemNoun="articles"
        resultCount={isFiltering ? results.length : blogsArray.length}
        extraButton={
          <>
            <Link href="/blog/create" className="ph-btn ph-btn--quiet">
              <FontAwesomeIcon icon={faPlus} aria-hidden="true" />
              {t("Write an article")}
            </Link>
            <ViewToggle detailed={detailed} onChange={setDetailed} />
          </>
        }
      />

      {pinnedBlogs.length > 0 && !isFiltering ? (
        <section className="catalogue__section">
          <h2>{t("Start here")}</h2>
          {grid(pinnedBlogs)}
        </section>
      ) : null}

      <section className="catalogue__section">
        {isFiltering ? null : <h2>{t("All articles")}</h2>}
        {grid(results)}
        {results.length === 0 && isFiltering ? (
          <p className="catalogue__note">
            {t("No articles match these filters")}
          </p>
        ) : null}
      </section>
    </main>
  );
}
