import TemplateCache from '../../utils/templateCache';
import { localizeUiTemplate, uiLabel } from '../../utils/uiLanguage';

export function getDefaultThemeTemplate(applied: boolean): string {
    const template = localizeUiTemplate(TemplateCache.load(__dirname, 'default-theme'), {
        "dx.bi look (built in)": "Yerleşik dx.bi teması",
        Default: "Varsayılan",
    });

    return template
        .replace("{{ disabled }}", applied ? "disabled" : "")
        .replace("{{ label }}", applied ? uiLabel("Applied", "Uygulandı") : uiLabel("Apply", "Uygula"))
        .replace("{{ backgroundColor }}", applied ? "var(--overlay-color)" : "var(--secondary-accent-color)");
}
