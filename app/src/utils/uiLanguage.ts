import type PluginOption from "../interfaces/PluginSettingSchema";

export function isTurkishUi(): boolean {
    const root = document.documentElement;
    if (root.hasAttribute("data-dx-turkish")) return true;
    return /^tr(?:[-_]|$)/i.test(root.lang);
}

export function uiLabel(english: string, turkish: string): string {
    return isTurkishUi() ? turkish : english;
}

export function uiSetting(option: PluginOption): PluginOption {
    return isTurkishUi() && option.turkish ? { ...option, ...option.turkish } : option;
}

/** Translate the static copy of an app-owned HTML template before inserting its values. */
export function localizeUiTemplate(template: string, labels: Readonly<Record<string, string>>): string {
    if (!isTurkishUi()) return template;
    const translate = (text: string) => Object.hasOwn(labels, text) ? labels[text] : text;
    return template
        .replace(/>(\s*)([^<>]+?)(\s*)(?=<)/g, (_, before, text, after) => `>${before}${translate(text)}${after}`)
        .replace(/\b(title|placeholder|aria-label)="([^"]+)"/g, (_, attr, text) => `${attr}="${translate(text)}"`);
}
