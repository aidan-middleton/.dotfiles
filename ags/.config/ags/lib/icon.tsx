import AstalWp from "gi://AstalWp?version=0.1"
import Gio from "gi://Gio?version=2.0"
import GioUnix from "gi://GioUnix?version=2.0"

const cache = new Map<string, Gio.Icon>()

export function findDesktopInfo(wmClass: string): GioUnix.DesktopAppInfo | null {
    const byWmClass = Gio.AppInfo.get_all().find(
        (info): info is GioUnix.DesktopAppInfo =>
            info instanceof GioUnix.DesktopAppInfo && info.get_startup_wm_class() === wmClass,
    )
    if (byWmClass) return byWmClass

    return (
        GioUnix.DesktopAppInfo.new(`${wmClass}.desktop`) ??
        GioUnix.DesktopAppInfo.new(`${wmClass.toLowerCase()}.desktop`)
    )
}

export function classIcon(wmClass: string): Gio.Icon {
    const cached = cache.get(wmClass)
    if (cached) return cached

    const icon =
        findDesktopInfo(wmClass)?.get_icon() ??
        Gio.ThemedIcon.new_from_names([wmClass, wmClass.toLowerCase(), "application-x-executable"])

    cache.set(wmClass, icon)
    return icon
}

export function streamAppIcon(stream: AstalWp.Stream): Gio.Icon {
    const candidates = [stream.description, stream.name].filter(
        (s): s is string => typeof s === "string" && s.length > 0,
    )

    for (const candidate of candidates) {
        const info = findDesktopInfo(candidate)
        if (info) return info.get_icon() ?? Gio.ThemedIcon.new("application-x-executable")
    }

    return Gio.ThemedIcon.new_from_names([
        ...candidates,
        ...candidates.map((c) => c.toLowerCase()),
        "application-x-executable",
    ])
}
