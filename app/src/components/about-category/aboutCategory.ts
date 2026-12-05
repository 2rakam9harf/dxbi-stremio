import TemplateCache from '../../utils/templateCache';
import { VALID_RENDERERS } from '../../interfaces/RendererTypes';
import { VALID_EXTERNAL_PLAYERS, type ExternalPlayer } from '../../interfaces/ExternalPlayerTypes';
import { localizeUiTemplate } from '../../utils/uiLanguage';

const TURKISH = {
    "dx.bi desktop app": "dx.bi masaüstü uygulaması",
    "Help, updates and watch parties:": "Yardım, güncellemeler ve birlikte izleme:",
    "join the dx.bi Discord": "dx.bi Discord sunucusuna katılın",
    "Support dx.bi on Buy Me a Coffee": "Buy Me a Coffee üzerinden dx.bi’yi destekle",
    "☕ Support dx.bi": "☕ dx.bi’yi destekle",
    "Updates &amp; Discord": "Güncellemeler ve Discord",
    "Check for updates on startup": "Açılışta güncellemeleri denetle",
    "Discord Rich Presence": "Discord etkinlik durumu",
    "Check For Updates": "Güncellemeleri denetle",
    Window: "Pencere",
    "Window transparency": "Pencere saydamlığı",
    "Note: The Window transparency option has to be enabled for themes that support window transparency to work. However,": "Saydamlığı destekleyen temaların çalışması için Pencere saydamlığı seçeneği açık olmalıdır. Bu özellik",
    "this is still experimental and also uses more resources": "henüz deneyseldir ve daha fazla kaynak kullanır",
    ", so don't enable it unless you're using a theme that utilizes it.": ". Yalnızca kullandığınız tema gerektiriyorsa açın.",
    Playback: "Oynatma",
    "External Player": "Harici oynatıcı",
    "Disabled (Default)": "Kapalı (varsayılan)",
    "VLC Path (optional)": "VLC dosya yolu (isteğe bağlı)",
    "MPV Path (optional)": "mpv dosya yolu (isteğe bağlı)",
    "Auto-detect (leave empty)": "Otomatik algılamak için boş bırakın",
    "Note: When enabled, streams will always open in the selected external player instead of the built-in player. The player must be installed on your system. You can optionally set a custom path to the player executable.": "Etkinleştirildiğinde kaynaklar seçili harici oynatıcıda açılır. Oynatıcı bilgisayarda yüklü olmalıdır. İsterseniz çalıştırılabilir dosyasının yolunu belirtebilirsiniz.",
    Graphics: "Grafik",
    "ANGLE graphics backend": "ANGLE grafik altyapısı",
    "Auto (Default)": "Otomatik (varsayılan)",
    "DirectX 11 (Windows only)": "DirectX 11 (yalnızca Windows)",
    "DirectX 9 (Windows only)": "DirectX 9 (yalnızca Windows)",
    Software: "Yazılım",
    "Note: Auto uses DirectX 11 on Windows, OpenGL on Linux and Metal on macOS. If you encounter any issues like not being able to switch audio tracks in some streams, try switching to OpenGL.": "Otomatik seçenek Windows’ta DirectX 11, Linux’ta OpenGL ve macOS’ta Metal kullanır. Örneğin bazı kaynaklarda ses parçasını değiştiremiyorsanız OpenGL’i deneyin.",
    "More plugins &amp; themes": "Diğer eklentiler ve temalar",
    "Community Plugins &amp; Themes": "Topluluk eklentileri ve temaları",
    "Community Marketplace": "Topluluk mağazası",
};

export function getAboutCategoryTemplate(
    version: string,
    checkForUpdatesOnStartup: boolean,
    discordRichPresence: boolean,
    enableTransparentThemes: boolean,
    currentAngle: string,
    currentExternalPlayer: ExternalPlayer = 'disabled',
    vlcCustomPath: string = '',
    mpvCustomPath: string = ''
): string {
    let template = localizeUiTemplate(TemplateCache.load(__dirname, 'about-category'), TURKISH);

    template = template
        .replace("{{ version }}", version)
        .replace("{{ checkForUpdatesOnStartup }}", checkForUpdatesOnStartup ? "checked" : "")
        .replace("{{ discordrichpresence }}", discordRichPresence ? "checked" : "")
        .replace("{{ enableTransparentThemes }}", enableTransparentThemes ? "checked" : "")
        .replace("{{ disabled }}", process.platform == "darwin" ? "disabled" : "")
        .replace("{{ disabled_d3d11 }}", process.platform != "win32" ? "disabled" : "")
        .replace("{{ disabled_d3d9 }}", process.platform != "win32" ? "disabled" : "")

    VALID_RENDERERS.forEach(renderer => {
        const placeholder = `{{ selected_${renderer} }}`;
        const replacement = (currentAngle === renderer) ? "selected" : "";
        template = template.replace(placeholder, replacement);
    });

    VALID_EXTERNAL_PLAYERS.forEach(player => {
        const placeholder = `{{ selected_${player} }}`;
        const replacement = (currentExternalPlayer === player) ? "selected" : "";
        template = template.replace(placeholder, replacement);
    });

    template = template
        .replace('{{ vlc_path_display }}', currentExternalPlayer === 'vlc' ? '' : 'none')
        .replace('{{ mpv_path_display }}', currentExternalPlayer === 'mpv' ? '' : 'none')
        .replace('{{ vlc_custom_path }}', vlcCustomPath)
        .replace('{{ mpv_custom_path }}', mpvCustomPath);

    return template;
}
