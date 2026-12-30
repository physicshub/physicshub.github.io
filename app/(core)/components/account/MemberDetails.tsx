"use client";
// The optional questions about who uses the site. Asked once, after the
// nickname, one at a time: a tap answers and moves on. On /account they are all
// on one page. The age comes first and decides: under 16 nothing else is asked
// and nothing is kept. Answers are only kept after the consent below, which also
// offers three separate permissions, never ticked in advance; its
// wording belongs to CONSENT_VERSION (lib/community.ts), so change the two
// together, with the privacy policy.

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faChalkboardUser,
  faCode,
  faHouseUser,
  faLightbulb,
  faUserGraduate,
} from "@fortawesome/free-solid-svg-icons";
import Flag from "../Flag.jsx";
import Popup, { type PopupButton } from "../Popup";
import { stageYears } from "../SchoolSteps.jsx";
import { LEVELS } from "../../data/tags.js";
import useAuth, { refreshProfile } from "../../hooks/useAuth";
import useCurriculum from "../../hooks/useCurriculum";
import useTranslation from "../../hooks/useTranslation";
import {
  CONSENT_VERSION,
  NO_DETAILS,
  saveMemberDetails,
  type MemberDetails,
} from "../../lib/community";

const UNDER_16 = "under-16"; // never sent

type Question = "age_band" | "role" | "level" | "country";
type Permission = "allow_email" | "allow_research" | "allow_activity";
type Option = { value: string; name: string; art?: ReactNode };

const QUESTIONS: Question[] = ["age_band", "role", "level", "country"];
const TITLES: Record<Question, string> = {
  age_band: /* i18n */ "How old are you?",
  role: /* i18n */ "Which one are you?",
  level: /* i18n */ "What level do you study or teach?",
  country: /* i18n */ "Where do you live?",
};
const HINTS: Record<Question, string> = {
  age_band:
    /* i18n */ "Four optional questions. Your account works the same if you skip them.",
  role: /* i18n */ "Pick the closest one.",
  level: /* i18n */ "The one you are on now.",
  country: /* i18n */ "Only the country, nothing more.",
};

const PERMISSIONS: [Permission, string][] = [
  [
    "allow_email",
    /* i18n */ "Email me news about PhysicsHub, tools for teachers and offers from sponsors. Sponsors never get my address.",
  ],
  [
    "allow_research",
    /* i18n */ "Email me invitations to surveys and interviews that help improve PhysicsHub.",
  ],
  [
    "allow_activity",
    /* i18n */ "Combine my answers with my activity (days I used a simulation, setups I saved, presets I published) to share more detailed totals with partners.",
  ],
];

const AGES = ["16-17", "18-24", "25-44", "45+"];
const ROLES = [
  { value: "student", name: /* i18n */ "Student", icon: faUserGraduate },
  { value: "teacher", name: /* i18n */ "Teacher", icon: faChalkboardUser },
  { value: "parent", name: /* i18n */ "Parent", icon: faHouseUser },
  { value: "developer", name: /* i18n */ "Developer", icon: faCode },
  {
    value: "enthusiast",
    name: /* i18n */ "Curious about physics",
    icon: faLightbulb,
  },
];
const SCHOOL_LEVELS = [
  LEVELS.elementary,
  LEVELS.lowerSecondary,
  LEVELS.upperSecondary,
  LEVELS.undergraduate,
];
// The countries with a flag of ours, by curriculum id; the others are in a list.
const FLAGGED: Record<string, string> = {
  us: "US",
  uk: "GB",
  in: "IN",
  au: "AU",
  it: "IT",
  sg: "SG",
};
// ISO 3166-1; the browser knows the names.
const COUNTRIES =
  "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW".split(
    " "
  );

function useDetailsForm(saved: MemberDetails | null) {
  const [draft, setDraft] = useState<Partial<MemberDetails>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const values: MemberDetails = { ...NO_DETAILS, ...saved, ...draft };

  const save = async (details: MemberDetails) => {
    setBusy(true);
    const { error } = await saveMemberDetails(details);
    if (!error) {
      await refreshProfile();
      setDraft({});
    }
    setError(error);
    setBusy(false);
    return !error;
  };

  return {
    values,
    /** Old enough for the other questions. */
    asked: values.age_band !== null && values.age_band !== UNDER_16,
    error,
    busy,
    set: (name: Question | Permission, value: string | boolean | null) => {
      setDraft((current) => ({ ...current, [name]: value }));
      setError(null);
    },
    /** Only from a button that says the reader agrees. */
    agree: () => save({ ...values, consent_version: CONSENT_VERSION }),
    clear: () => save(NO_DETAILS),
  };
}

/** Every country as [code, name], in the reader's language and its order. */
function useCountries() {
  const { language } = useTranslation();
  return useMemo(() => {
    const names = new Intl.DisplayNames([language || "en"], { type: "region" });
    return COUNTRIES.map((code) => [code, names.of(code) ?? code]).sort(
      ([, a], [, b]) => a.localeCompare(b, language || "en")
    );
  }, [language]);
}

function useOptions(question: Question): Option[] {
  const { t } = useTranslation();
  const { curriculumId } = useCurriculum();
  const countries = useCountries();
  switch (question) {
    case "age_band":
      return [
        { value: UNDER_16, name: t("Under 16") },
        ...AGES.map((value) => ({ value, name: value.replace("-", "–") })),
      ];
    case "role":
      return ROLES.map(({ value, name, icon }) => ({
        value,
        name: t(name),
        art: <FontAwesomeIcon icon={icon} />,
      }));
    case "level":
      // A staircase: each step is higher than the one before.
      return SCHOOL_LEVELS.map((level, i) => ({
        value: level.id,
        name: t(level.name),
        art: (
          <b
            className="ask__step"
            data-color={level.color}
            style={{ "--rise": i } as CSSProperties}
          >
            {stageYears(level)}
          </b>
        ),
      }));
    case "country":
      // The reader's own first, as far as their curriculum tells.
      return Object.keys(FLAGGED)
        .sort((a, b) => Number(b === curriculumId) - Number(a === curriculumId))
        .map((id) => ({
          value: FLAGGED[id],
          name: countries.find(([code]) => code === FLAGGED[id])![1],
          art: <Flag code={id} />,
        }));
  }
}

function Answers({
  question,
  value,
  onPick,
}: {
  question: Question;
  value: string | null;
  onPick: (value: string | null) => void;
}) {
  const { t } = useTranslation();
  const options = useOptions(question);
  const countries = useCountries();
  const listed = options.some((option) => option.value === value);
  return (
    <>
      <div className="ask__options" data-question={question}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            className="ask__option"
            aria-pressed={option.value === value}
            onClick={() => onPick(option.value)}
          >
            {option.art ? (
              <span className="ask__art" aria-hidden="true">
                {option.art}
              </span>
            ) : null}
            <span>{option.name}</span>
          </button>
        ))}
      </div>
      {question === "country" ? (
        <select
          className="popup-input ask__others"
          aria-label={t("Another country")}
          value={listed ? "" : (value ?? "")}
          onChange={(event) => onPick(event.target.value || null)}
        >
          <option value="">{t("Another country")}…</option>
          {countries.map(([code, name]) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </select>
      ) : null}
    </>
  );
}

function Consent({
  values,
  onAllow,
}: {
  values: MemberDetails;
  onAllow: (name: Permission, allowed: boolean) => void;
}) {
  const { t } = useTranslation();
  return (
    <div>
      <p className="ask__consent">
        {t(
          "I agree that PhysicsHub keeps these answers with my account to know who uses the site and, to help fund it, shares totals such as “40% are teachers” with partners. Never my name, my email or my own answers."
        )}
      </p>
      <fieldset className="ask__permissions">
        <legend>{t("Only if you want, you can also allow:")}</legend>
        {PERMISSIONS.map(([name, text]) => (
          <label key={name} className="popup-check">
            <input
              type="checkbox"
              checked={values[name]}
              onChange={(event) => onAllow(name, event.target.checked)}
            />
            <span>{t(text)}</span>
          </label>
        ))}
      </fieldset>
      <p className="popup-note">
        {t("You can change or delete your answers at any time.")}{" "}
        <Link href="/privacy" target="_blank">
          {t("Privacy Policy")}
        </Link>
      </p>
    </div>
  );
}

function Failure({ error }: { error: string | null }) {
  const { t } = useTranslation();
  return error ? (
    <p className="account-error" role="alert">
      {t(error)}
    </p>
  ) : null;
}

/** Asked once, after the nickname. "Not now" counts as an answer. */
export function MemberDetailsDialog() {
  const { user, nicknameChosen, details } = useAuth();
  // null is "never asked"; undefined is "not loaded yet".
  if (
    !user ||
    !nicknameChosen ||
    details !== null ||
    document.body.dataset.embed === "1"
  )
    return null;
  return <Dialog key={user.id} />;
}

const LAST = QUESTIONS.length; // the step after the questions: the consent

function Dialog() {
  const { t } = useTranslation();
  const form = useDetailsForm(null);
  const [closed, setClosed] = useState(false);
  const [{ step, back }, setStep] = useState({ step: 0, back: false });
  const stepRef = useRef<HTMLDivElement>(null);
  const question = QUESTIONS[step] as Question | undefined;
  const tooYoung = form.values.age_band === UNDER_16 && step > 0;

  // The answer that was pressed is gone: move the focus to the new question.
  useEffect(() => {
    if (step === 0 && !back) return;
    // The closing words for the under 16s have no body: the dialog itself.
    const next =
      stepRef.current ?? document.querySelector<HTMLElement>(".popup");
    next?.focus({ preventScroll: true });
  }, [step, back]);

  const go = (to: number) => setStep({ step: to, back: to < step });
  const skip = () => {
    setClosed(true); // even if it can't be saved: it asks again another day
    form.clear();
  };

  const backButton = { label: "Back", onClick: () => go(step - 1) };
  let title: string;
  let description: string | undefined;
  let buttons: PopupButton[];
  if (tooYoung) {
    title = /* i18n */ "That's all, thank you";
    description = /* i18n */ "We don't ask or keep anything else.";
    buttons = [backButton, { label: "Close", type: "primary", onClick: skip }];
  } else if (question) {
    title = TITLES[question];
    description = HINTS[question];
    buttons =
      step === 0
        ? [{ label: "Not now", onClick: skip }]
        : [
            backButton,
            {
              label: "Prefer not to say",
              onClick: () => {
                form.set(question, null);
                go(step + 1);
              },
            },
          ];
  } else {
    title = /* i18n */ "Can we keep your answers?";
    description = /* i18n */ "Without your agreement nothing is saved.";
    buttons = [
      { label: /* i18n */ "Don't save", onClick: skip, disabled: form.busy },
      {
        label: "I agree, save",
        type: "primary",
        disabled: form.busy,
        onClick: () => form.agree(),
      },
    ];
  }

  return (
    <Popup
      isOpen={!closed}
      onClose={skip}
      popupContent={{ title, description, buttons }}
    >
      {tooYoung ? null : (
        <div className="ask" data-clarity-mask="True">
          <div
            className="ask__track"
            role="progressbar"
            aria-label={t("Progress")}
            aria-valuemin={0}
            aria-valuemax={LAST}
            aria-valuenow={step}
            style={{ "--at": step / LAST } as CSSProperties}
          />
          <div
            key={step}
            ref={stepRef}
            className="ask__question"
            data-back={back || undefined}
            role="group"
            aria-label={t(title)}
            tabIndex={-1}
          >
            {question ? (
              <Answers
                question={question}
                value={form.values[question]}
                onPick={(value) => {
                  form.set(question, value);
                  if (value) go(step + 1);
                }}
              />
            ) : (
              <>
                <Summary values={form.values} onEdit={go} />
                <Consent values={form.values} onAllow={form.set} />
                <Failure error={form.error} />
              </>
            )}
          </div>
        </div>
      )}
    </Popup>
  );
}

/** What would be kept; each answer leads back to its question. */
function Summary({
  values,
  onEdit,
}: {
  values: MemberDetails;
  onEdit: (step: number) => void;
}) {
  return (
    <div className="ask__summary">
      {QUESTIONS.map((question, i) =>
        values[question] ? (
          <SummaryAnswer
            key={question}
            question={question}
            value={values[question]}
            onClick={() => onEdit(i)}
          />
        ) : null
      )}
    </div>
  );
}

function SummaryAnswer({
  question,
  value,
  onClick,
}: {
  question: Question;
  value: string;
  onClick: () => void;
}) {
  const { t } = useTranslation();
  const options = useOptions(question);
  const countries = useCountries();
  const name =
    options.find((option) => option.value === value)?.name ??
    countries.find(([code]) => code === value)?.[1];
  return (
    <button
      type="button"
      className="ph-btn ph-btn--ghost ph-btn--sm"
      onClick={onClick}
      aria-label={`${t("Change")}: ${name}`}
    >
      {name}
    </button>
  );
}

/** The same questions on /account, where the consent is also withdrawn. */
export function MemberDetailsSection() {
  const { t } = useTranslation();
  const { details } = useAuth();
  return (
    <section id="about-you">
      <h2>{t("About you")}</h2>
      <p className="pj-lead">
        {t("Optional answers that only PhysicsHub can read.")}
      </p>
      {details === undefined ? (
        <p className="account-empty">{t("Loading…")}</p>
      ) : (
        <SectionForm details={details} />
      )}
    </section>
  );
}

function SectionForm({ details }: { details: MemberDetails | null }) {
  const { t } = useTranslation();
  const form = useDetailsForm(details);
  const [saved, setSaved] = useState(false);
  const [editing, setEditing] = useState(false);

  const run = async (action: () => Promise<boolean>) => {
    setSaved(false);
    const done = await action();
    setSaved(done);
    if (done) setEditing(false);
  };

  const deleteButton = details?.consent_version ? (
    <button
      type="button"
      className="ph-btn ph-btn--quiet ph-btn--danger"
      disabled={form.busy}
      onClick={() => run(form.clear)}
    >
      {t("Delete my answers")}
    </button>
  ) : null;

  if (deleteButton && !editing)
    return (
      <div className="account-details">
        <Summary values={form.values} onEdit={() => setEditing(true)} />
        {PERMISSIONS.filter(([name]) => form.values[name]).map(
          ([name, text]) => (
            <p key={name} className="popup-note">
              ✓ {t(text)}
            </p>
          )
        )}
        <Failure error={form.error} />
        <div className="account-actions">
          <button
            type="button"
            className="ph-btn ph-btn--ghost"
            onClick={() => {
              setSaved(false);
              setEditing(true);
            }}
          >
            {t("Change")}
          </button>
          {deleteButton}
          <span role="status">{saved ? t("Saved.") : null}</span>
        </div>
      </div>
    );

  return (
    <div className="account-details">
      {QUESTIONS.filter(
        (question) => question === "age_band" || form.asked
      ).map((question) => (
        <fieldset key={question}>
          <legend>{t(TITLES[question])}</legend>
          <Answers
            question={question}
            value={form.values[question]}
            // The chosen one again: no answer.
            onPick={(value) => {
              setSaved(false);
              form.set(
                question,
                value === form.values[question] ? null : value
              );
            }}
          />
        </fieldset>
      ))}
      {form.asked ? (
        <Consent
          values={form.values}
          onAllow={(name, allowed) => {
            setSaved(false);
            form.set(name, allowed);
          }}
        />
      ) : null}
      {form.values.age_band === UNDER_16 ? (
        <p>{t("We don't ask or keep anything else.")}</p>
      ) : null}
      <Failure error={form.error} />
      <div className="account-actions">
        {form.asked ? (
          <button
            type="button"
            className="ph-btn ph-btn--primary"
            disabled={form.busy}
            onClick={() => run(form.agree)}
          >
            {t("I agree, save")}
          </button>
        ) : null}
        {deleteButton}
        <span role="status">{saved ? t("Saved.") : null}</span>
      </div>
    </div>
  );
}
