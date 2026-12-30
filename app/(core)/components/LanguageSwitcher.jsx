"use client";

import { useEffect, useState } from "react";
import useTranslation from "../hooks/useTranslation.ts";
import LANGUAGES from "../locales/meta.json";
import Tiles from "./Tiles.jsx";

const getStoredLang = () => {
  const cookie = document.cookie.match(/(?:^|; )googtrans=\/[^/]+\/([^;]+)/);
  return cookie && LANGUAGES[cookie[1]] ? cookie[1] : "en";
};

const setLangCookie = (languageCode) => {
  const hostname = window.location.hostname;
  const isLocal = hostname === "localhost" || hostname === "127.0.0.1";
  const domainAttr = isLocal ? "" : `; domain=.${hostname}`;
  document.cookie = `googtrans=/en/${languageCode}; path=/${domainAttr}; SameSite=Lax`;
};

export default function LanguageSwitcher() {
  const { t } = useTranslation();
  const [language, setLanguage] = useState("en");

  useEffect(() => {
    setLanguage(getStoredLang());
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const change = (value) => {
    setLanguage(value);
    setLangCookie(value);
    window.dispatchEvent(
      new CustomEvent("gtrans:languagechange", { detail: { lang: value } })
    );
  };

  return (
    <Tiles
      label={t("Language")}
      options={Object.entries(LANGUAGES).map(([code, { name }]) => ({
        id: code,
        name: <span className="notranslate">{name}</span>,
      }))}
      value={language}
      onChange={change}
    />
  );
}
