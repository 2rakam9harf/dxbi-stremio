import { marked } from "marked";
import TemplateCache from "../../utils/templateCache";
import { localizeUiTemplate } from "../../utils/uiLanguage";

export async function getUpdateModalTemplate(currentVersion: string, latestVersion: string, releaseNotes: string): Promise<string> {
    const template = localizeUiTemplate(TemplateCache.load(__dirname, 'update-modal'), {
        Close: "Kapat",
        "Update Available": "Güncelleme var",
        "Update Available for dx.bi!": "dx.bi için güncelleme var!",
        "Update {{ newVersion }}": "{{ newVersion }} güncellemesi",
        Ignore: "Yoksay",
        "View on GitHub": "GitHub’da görüntüle",
        Download: "İndir",
    });
    
    const markdown = await marked(releaseNotes, { gfm: true, breaks: true });

    return template
        .replace("{{ releaseNotes }}", markdown)
        .replace(/\{\{\s*currentVersion\s*\}\}/g, currentVersion)
        .replace(/\{\{\s*newVersion\s*\}\}/g, latestVersion);
}
