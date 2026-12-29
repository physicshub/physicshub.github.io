// app/(core)/components/theory/BasicComponents.tsx
import React from "react";
import useTranslation from "../../../(core)/hooks/useTranslation.ts";
import { EditableProps, Children } from "./types";
import { EditableWrapper } from "./EditableWrapper";

// TheorySection - Now just a container without editable title
export const TheorySection: React.FC<
  { id?: string; title?: string; className?: string } & Children & EditableProps
> = ({ id, children, className }) => {
  const { meta } = useTranslation();
  const isCompleted = meta?.completed || false;
  return (
    <section
      id={id}
      className={["theory-section", className, isCompleted ? "notranslate" : ""]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="theory-blocks">{children}</div>
    </section>
  );
};

export const TheorySectionTitle: React.FC<
  { id?: string } & Children & EditableProps
> = ({ children, id, ...props }) => (
  <EditableWrapper
    as="h2"
    id={id}
    className="theory-section-title"
    placeholder={/* i18n */ "Section title, best as a question"}
    {...props}
  >
    {children}
  </EditableWrapper>
);

// TheoryParagraph
export const TheoryParagraph: React.FC<Children & EditableProps> = ({
  children,
  ...props
}) => (
  <EditableWrapper
    as="p"
    className="theory-paragraph"
    placeholder={/* i18n */ "Write here. Enter starts a new paragraph."}
    {...props}
  >
    {children}
  </EditableWrapper>
);

// TheorySubheading
export const TheorySubheading: React.FC<Children & EditableProps> = ({
  children,
  ...props
}) => (
  <EditableWrapper
    as="h3"
    className="theory-subheading"
    placeholder={/* i18n */ "Subsection title"}
    {...props}
  >
    {children}
  </EditableWrapper>
);

// TheorySubtitle
export const TheorySubtitle: React.FC<
  { level?: number } & Children & EditableProps
> = ({ level = 1, children, ...props }) => {
  const sizes = [
    "text-lg font-semibold mt-2 mb-1",
    "text-base font-semibold mt-2 mb-1",
    "text-sm font-normal mt-1 mb-1",
  ];
  const style = sizes[level - 1] || sizes[2];
  return (
    <EditableWrapper
      as="h4"
      className={`theory-subtitle ${style}`}
      placeholder={/* i18n */ "Small heading"}
      {...props}
    >
      {children}
    </EditableWrapper>
  );
};

// TheoryNote
export const TheoryNote: React.FC<Children & EditableProps> = ({
  children,
  ...props
}) => (
  <div className="theory-note">
    <EditableWrapper
      as="div"
      className="note-content"
      fieldToUpdate="text"
      placeholder={/* i18n */ "Write a note"}
      {...props}
    >
      {children}
    </EditableWrapper>
  </div>
);
