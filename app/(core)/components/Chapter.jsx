// The catalogue card, for simulations and articles alike. Compact by default
// (cover, name, level and difficulty; `formula`, ready-made KaTeX HTML, takes
// their place while the card is pointed at); `detailed` adds the description and
// keeps the formula in view. The title's link is stretched over the whole card,
// so no wrapper between .chapter-card and the link may get a `position`.
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBookmark } from "@fortawesome/free-solid-svg-icons";
import useTranslation from "../hooks/useTranslation.ts";
import useCurriculum from "../hooks/useCurriculum.ts";
import { DIFFICULTIES } from "../data/tags.js";
import { describePlacement, getPlacement } from "../data/curricula.js";
import Cover from "./Cover.jsx";
import DifficultyBars from "./DifficultyBars.jsx";
import { articleCover, simulationCover } from "../utils/coverName.js";

export default function Chapter(props) {
  const { t, meta } = useTranslation();
  const { curriculumId } = useCurriculum();
  const { detailed, isABlog, desc, thumbnail, readingTime, formula } = props;
  const name = props.shortName ?? props.name;
  // The level is worded in the reader's own school system.
  const placement = getPlacement(props, curriculumId);
  const level = placement?.stage;
  const difficulty = DIFFICULTIES[props.difficulty];
  const cover = isABlog
    ? articleCover(props.slug)
    : simulationCover(props.link);

  return (
    <article
      id={props.id}
      className={`chapter-card ${detailed ? "chapter-card--detailed" : ""} ${
        meta?.completed ? "notranslate" : ""
      }`}
    >
      {cover ? (
        <div className="chapter-card-cover">
          <Cover name={cover} title={name} />
        </div>
      ) : (
        <div className="chapter-card-cover">
          {thumbnail ? (
            // Articles can point at arbitrary external images.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={thumbnail}
              alt=""
              loading="lazy"
              decoding="async"
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
            />
          ) : null}
        </div>
      )}
      <div className="chapter-card-body">
        <h2>
          <Link href={isABlog ? `/blog/${props.slug}` : props.link}>
            {t(name)}
          </Link>
        </h2>
        {detailed && desc ? <p>{t(desc)}</p> : null}
        <div className="chapter-card-foot">
          <div className="chapter-card-facts">
            <span title={describePlacement(placement, t) || undefined}>
              {props.saved ? (
                <b className="chapter-card-saved">
                  <FontAwesomeIcon icon={faBookmark} aria-hidden="true" />
                  {t("Saved")}{" "}
                </b>
              ) : null}
              {level ? (
                <span className="level-chip" data-color={level.color}>
                  {t(level.name)}
                </span>
              ) : null}
              {readingTime > 0 ? ` ${readingTime} ${t("min")}` : null}
            </span>
            {difficulty ? (
              <span className="chapter-card-difficulty">
                <DifficultyBars id={props.difficulty} />
                {t(difficulty.name)}
              </span>
            ) : null}
          </div>
          {formula ? (
            <div
              className="chapter-card-formula notranslate"
              aria-hidden="true"
              dangerouslySetInnerHTML={{ __html: formula }}
            />
          ) : null}
        </div>
      </div>
    </article>
  );
}
