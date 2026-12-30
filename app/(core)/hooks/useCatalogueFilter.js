"use client";
// Filter and sort of a catalogue page, kept in the URL
// (?q=&levels=&difficulty=&tags=&sort=) so a narrowed view can be shared.
import { useCallback, useEffect, useState } from "react";
import { DEFAULT_SORT, EMPTY_FILTER } from "../utils/catalogFilters.js";

const URL_PARAM = {
  text: "q",
  tags: "tags",
  levels: "levels",
  difficulties: "difficulty",
  sort: "sort",
};

const readFilterFromUrl = () => {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  const split = (key) => params.get(key)?.split(",").filter(Boolean) || [];

  const text = params.get(URL_PARAM.text) || "";
  const tags = split(URL_PARAM.tags);
  const levels = split(URL_PARAM.levels);
  const difficulties = split(URL_PARAM.difficulties);
  const sort = params.get(URL_PARAM.sort) || DEFAULT_SORT;

  if (
    !text &&
    !tags.length &&
    !levels.length &&
    !difficulties.length &&
    sort === DEFAULT_SORT
  ) {
    return null;
  }
  return { text, tags, levels, difficulties, sort };
};

const writeFilterToUrl = ({ text, tags, levels, difficulties, sort }) => {
  if (typeof window === "undefined") return;
  const params = new URLSearchParams();
  if (text.trim()) params.set(URL_PARAM.text, text);
  if (tags.length) params.set(URL_PARAM.tags, tags.join(","));
  if (levels.length) params.set(URL_PARAM.levels, levels.join(","));
  if (difficulties.length)
    params.set(URL_PARAM.difficulties, difficulties.join(","));
  if (sort && sort !== DEFAULT_SORT) params.set(URL_PARAM.sort, sort);

  const query = params.toString();
  const url = query
    ? `${window.location.pathname}?${query}`
    : window.location.pathname;
  window.history.replaceState(null, "", url);
};

export default function useCatalogueFilter() {
  const [filter, setFilter] = useState(EMPTY_FILTER);
  // After mount: the server doesn't know the query.
  useEffect(() => {
    const fromUrl = readFilterFromUrl();
    if (fromUrl) setFilter(fromUrl);
  }, []);
  const change = useCallback((next) => {
    setFilter(next);
    writeFilterToUrl(next);
  }, []);
  return [filter, change];
}
