// app/(core)/components/theory/TheoryTable.tsx
import React, { useCallback } from "react";
import useTranslation from "../../../../../app/(core)/hooks/useTranslation.ts";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faMinus, faPlus } from "@fortawesome/free-solid-svg-icons";
import { EditableProps } from "../types.ts";
import { parseBoldText, readText } from "../utils.tsx";

interface TheoryTableProps extends EditableProps {
  columns: string[];
  data: Array<Record<string, unknown>>;
}

export const TheoryTable: React.FC<TheoryTableProps> = ({
  columns,
  data,
  isEditing,
  onContentUpdate,
  sectionIndex,
  blockIndex,
}) => {
  const { t, meta } = useTranslation();
  const isCompleted = meta?.completed || false;
  const isBlockEditable =
    isEditing &&
    onContentUpdate &&
    sectionIndex !== undefined &&
    blockIndex !== undefined;
  const suppressWarning = isBlockEditable;

  const updateTable = useCallback(
    (newColumns: string[], newData: Array<Record<string, unknown>>) => {
      if (!isBlockEditable) return;

      onContentUpdate(sectionIndex, blockIndex, "columns", newColumns);
      onContentUpdate(sectionIndex, blockIndex, "data", newData);
    },
    [isBlockEditable, onContentUpdate, sectionIndex, blockIndex]
  );

  const freeName = (name: string) => {
    let n = 1;
    while (columns.includes(`${name} ${n}`)) n++;
    return `${name} ${n}`;
  };

  const handleHeaderBlur = (
    e: React.FocusEvent<HTMLElement>,
    colIndex: number,
    oldColName: string
  ) => {
    if (!isBlockEditable) return;

    let newColName = readText(e.target);
    if (newColName === oldColName) return;
    // A row is keyed by column name, so names are never empty nor repeated.
    if (!newColName || columns.includes(newColName))
      newColName = freeName(newColName || t("Column"));

    const newColumns = [...columns];
    newColumns[colIndex] = newColName;

    const newData = data.map((row) => {
      const newRow = { ...row };
      newRow[newColName] = newRow[oldColName];
      delete newRow[oldColName];
      return newRow;
    });

    updateTable(newColumns, newData);
  };

  const handleCellBlur = (
    e: React.FocusEvent<HTMLElement>,
    rowIndex: number,
    colName: string
  ) => {
    if (!isBlockEditable) return;

    const newContent = readText(e.target);
    const newData = [...data];
    newData[rowIndex] = { ...newData[rowIndex], [colName]: newContent };

    updateTable(columns, newData);
  };

  const handleAddRow = () => {
    if (!isBlockEditable) return;

    const newRow: Record<string, unknown> = {};
    columns.forEach((col) => (newRow[col] = ""));

    updateTable(columns, [...data, newRow]);
  };

  const handleAddColumn = () => {
    if (!isBlockEditable) return;

    const newColName = freeName(t("Column"));
    const newColumns = [...columns, newColName];

    const newData = data.map((row) => ({
      ...row,
      [newColName]: "",
    }));

    updateTable(newColumns, newData);
  };

  const handleRemoveColumn = () => {
    const last = columns[columns.length - 1];
    updateTable(
      columns.slice(0, -1),
      data.map((row) =>
        Object.fromEntries(Object.entries(row).filter(([key]) => key !== last))
      )
    );
  };

  return (
    <div className={`theory-table-wrap ${isCompleted ? "notranslate" : ""}`}>
      {isBlockEditable && (
        <div className="table-controls">
          <button
            type="button"
            onClick={handleAddRow}
            className="ph-btn ph-btn--quiet ph-btn--sm"
          >
            <FontAwesomeIcon icon={faPlus} /> {t("Add Row")}
          </button>
          <button
            type="button"
            onClick={handleAddColumn}
            className="ph-btn ph-btn--quiet ph-btn--sm"
          >
            <FontAwesomeIcon icon={faPlus} /> {t("Add Column")}
          </button>
          <button
            type="button"
            onClick={() => updateTable(columns, data.slice(0, -1))}
            disabled={data.length < 2}
            className="ph-btn ph-btn--quiet ph-btn--danger ph-btn--sm"
          >
            <FontAwesomeIcon icon={faMinus} /> {t("Remove last row")}
          </button>
          <button
            type="button"
            onClick={handleRemoveColumn}
            disabled={columns.length < 2}
            className="ph-btn ph-btn--quiet ph-btn--danger ph-btn--sm"
          >
            <FontAwesomeIcon icon={faMinus} /> {t("Remove last column")}
          </button>
        </div>
      )}
      <table className="theory-table">
        <thead>
          <tr>
            {columns.map((c, i) => (
              <th
                key={i}
                contentEditable={isBlockEditable}
                suppressContentEditableWarning={suppressWarning}
                onBlur={(e) => handleHeaderBlur(e, i, c)}
                className={isBlockEditable ? "editable-block" : ""}
              >
                {isBlockEditable ? c : parseBoldText(t(c))}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, r) => (
            <tr key={r}>
              {columns.map((c, i) => (
                <td
                  key={i}
                  contentEditable={isBlockEditable}
                  suppressContentEditableWarning={suppressWarning}
                  onBlur={(e) => handleCellBlur(e, r, c)}
                  className={isBlockEditable ? "editable-block" : ""}
                >
                  {isBlockEditable
                    ? (row[c] as string)
                    : parseBoldText(t(row[c] as string))}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
