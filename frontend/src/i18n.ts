import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import HttpBackend from "i18next-http-backend";
import { TY_DEBUG } from "../../common/src/Constants";

// Put all namespaces that need to be loaded here.
const namespaces = [
    "ui", 
    "login"
];

export async function initLangs() {
    await i18n
        .use(LanguageDetector)
        .use(HttpBackend)
        .use(initReactI18next)
        .init({
            backend: {
                loadPath: "/lang/{{lng}}/{{ns}}.json",
            },
            debug: TY_DEBUG === "development",
            fallbackLng: "en-GB",
            interpolation: {
                escapeValue: false, // not needed for react as it escapes by default
            },
        });

    // Load all the namespaces.
    await i18n.loadNamespaces(namespaces);
}

export default i18n;