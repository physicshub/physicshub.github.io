// app/(pages)/simulations/[id]/page.tsx
import chapters from "@/app/(core)/data/chapters";
import SimulationWrapper from "./_components/SimulationWrapper";
import type { SkeletonField } from "./_components/SimulationSkeleton";
import SimulationOverview from "./_components/SimulationOverview";
import RelatedArticles from "./_components/RelatedArticles";
import MoreSimulations, { type MoreCard } from "./_components/MoreSimulations";
import SimulationHead from "./_components/SimulationHead";
import CommunityPresets from "./_components/CommunityPresets";
import type { PresetField } from "@/app/(core)/components/community/presetFormat";
import type { PresetInputs } from "@/app/(core)/lib/community";
import { SITE_URL } from "@/app/(core)/constants/site.js";
import { coverAlt, coverImage } from "@/app/(core)/utils/coverName.js";
import { LEVELS, DIFFICULTIES } from "@/app/(core)/data/tags";
import { blogsArray } from "@/app/(core)/data/articles/index.js";
import { notFound } from "next/navigation";
import { Metadata } from "next";

export const dynamicParams = false;

type Props = {
  params: Promise<{ id: string }>;
};

// Funzione helper per uniformare l'estrazione dell'ID
function getSimulationId(path: string): string {
  const parts = path.split("simulations/");
  return parts.length > 1 ? parts[1].split(/[?#]/)[0] : "";
}

// `/simulations/test` is a browser benchmark, not a learning page — keep it out
// of the index.
const isIndexable = (chapter: { level?: string; link: string }) =>
  chapter.level !== "tool" && getSimulationId(chapter.link) !== "test";

export async function generateStaticParams() {
  return chapters.map((chapter) => ({
    // L'id generato deve essere identico a quello usato per la ricerca dopo
    id: getSimulationId(chapter.link),
  }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const chapter = chapters.find((c) => getSimulationId(c.link) === id);

  if (!chapter) return { title: "Simulation Not Found" };

  // The root layout's `title.template` appends " | PhysicsHub" to <title>.
  // OG/Twitter titles are not templated, so give them the suffixed form.
  // Kept short: search results cut a title at about 60 characters.
  const subject = /simulat|calculator|test/i.test(chapter.name)
    ? chapter.name
    : `${chapter.name} Simulation`;
  const title = `${subject} – Free Online`;
  const ogTitle = `${title} | PhysicsHub`;
  const description = chapter.desc;
  const canonical = `/simulations/${id}`;

  return {
    title: title,
    description: description,
    alternates: { canonical },
    robots: isIndexable(chapter)
      ? { index: true, follow: true }
      : { index: false, follow: true },
    openGraph: {
      type: "website",
      url: `${SITE_URL}${canonical}`,
      title: ogTitle,
      description: description,
      images: [`/og/${id}.jpg`],
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description: description,
      images: [`/og/${id}.jpg`],
    },
  };
}

// The parameters panel is client-rendered, so the loading skeleton has to
// reserve its height up front. Mirror DynamicInputs: a number field with a full
// min/max range is a slider (two lines), switches and colours are half-width tiles.
async function getSkeletonFields(id: string): Promise<SkeletonField[]> {
  try {
    const { INPUT_FIELDS, INITIAL_INPUTS } = await import(
      `@/app/(core)/data/configs/${id}.js`
    );
    const fields = INPUT_FIELDS as {
      type: string;
      min?: number;
      max?: number;
      showCondition?: (values: PresetInputs) => boolean;
    }[];
    return fields
      .filter((f) => f.showCondition?.(INITIAL_INPUTS) ?? true)
      .map((f) =>
        f.type === "number" &&
        typeof f.min === "number" &&
        typeof f.max === "number"
          ? "range"
          : f.type === "checkbox" || f.type === "color"
            ? "tile"
            : "line"
      );
  } catch {
    return [];
  }
}

// What the community presets section needs to describe a preset: the defaults
// (a preset shows only what it changes) and each field's label/unit/options.
// Plain data, so it crosses into the client component as props.
async function getPresetSchema(id: string): Promise<{
  fields: PresetField[];
  initialInputs: PresetInputs;
}> {
  try {
    const { INPUT_FIELDS, INITIAL_INPUTS } = await import(
      `@/app/(core)/data/configs/${id}.js`
    );
    const fields = (INPUT_FIELDS as PresetField[]).map(
      ({ name, label, type, unit, symbol, options }) => ({
        name,
        label,
        type,
        ...(unit ? { unit } : {}),
        ...(symbol ? { symbol } : {}),
        ...(Array.isArray(options)
          ? {
              options: options.map(({ value, label }) => ({ value, label })),
            }
          : {}),
      })
    );
    return { fields, initialInputs: INITIAL_INPUTS as PresetInputs };
  } catch {
    return { fields: [], initialInputs: {} };
  }
}

// Up to four simulations: the same topic first, then the ones that follow in the
// catalogue. Only what a card shows crosses into the client.
function sameTopic(chapter: (typeof chapters)[number]): MoreCard[] {
  const at = chapters.indexOf(chapter);
  const others = [...chapters.slice(at + 1), ...chapters.slice(0, at)];
  const near = (other: (typeof chapters)[number]) =>
    other.section === chapter.section ? 0 : 1;
  return others
    .sort((a, b) => near(a) - near(b))
    .slice(0, 4)
    .map(({ id, name, shortName, link, level, alsoFor, difficulty }) => ({
      id,
      name,
      shortName,
      link,
      level,
      alsoFor,
      difficulty,
    }));
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  const chapter = chapters.find((c) => getSimulationId(c.link) === id);

  if (!chapter) {
    notFound();
  }

  const level = LEVELS[chapter.level as keyof typeof LEVELS];

  const neighbour = (offset: number) => {
    const { name, shortName, link } = chapters.at(
      (chapters.indexOf(chapter) + offset) % chapters.length
    )!;
    return { name: shortName ?? name, link };
  };

  const canonical = `${SITE_URL}/simulations/${id}`;
  const relatedBlog = chapter.relatedBlogSlug
    ? blogsArray.find(
        (b: { slug: string }) => b.slug === chapter.relatedBlogSlug
      )
    : null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "LearningResource",
        "@id": `${canonical}#resource`,
        name: chapter.name,
        description: chapter.desc,
        url: canonical,
        image: {
          "@type": "ImageObject",
          url: `${SITE_URL}${coverImage(id)}`,
          width: 1200,
          height: 750,
          caption: coverAlt(id),
        },
        learningResourceType: "simulation",
        interactivityType: "active",
        isAccessibleForFree: true,
        inLanguage: "en",
        ...(level?.name ? { educationalLevel: level.name } : {}),
        ...(chapter.tags?.length
          ? { about: chapter.tags.map((t: { name: string }) => t.name) }
          : {}),
        publisher: { "@id": `${SITE_URL}/#organization` },
        ...(relatedBlog
          ? {
              isBasedOn: `${SITE_URL}/blog/${relatedBlog.slug}`,
            }
          : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: `${SITE_URL}/`,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Simulations",
            item: `${SITE_URL}/simulations`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: chapter.name,
            item: canonical,
          },
        ],
      },
    ],
  };

  return (
    <div className="simulation-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <SimulationHead
        chapter={{
          name: chapter.name,
          link: chapter.link,
          level: chapter.level,
          alsoFor: "alsoFor" in chapter ? chapter.alsoFor : undefined,
        }}
        difficulty={
          level ? (chapter.difficulty as keyof typeof DIFFICULTIES) : undefined
        }
        previous={neighbour(-1)}
        next={neighbour(1)}
      />

      {/* Slots: the community presets sit right under the interactive stage,
          then the concise overview; the recommended reading closes the page. */}
      <SimulationWrapper
        id={id}
        fields={await getSkeletonFields(id)}
        overview={<SimulationOverview id={id} chapter={chapter} />}
        more={<MoreSimulations simulations={sameTopic(chapter)} />}
        related={<RelatedArticles chapter={chapter} />}
        community={
          <CommunityPresets
            simId={id}
            simName={chapter.name}
            {...await getPresetSchema(id)}
          />
        }
      />
    </div>
  );
}
