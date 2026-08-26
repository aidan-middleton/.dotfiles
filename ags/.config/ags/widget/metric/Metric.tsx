import GLib from "gi://GLib?version=2.0"
import Gio from "gi://Gio?version=2.0"
import Gtk from "gi://Gtk?version=4.0"
import { Accessor } from "gnim"
import { createPoll } from "ags/time"
import { DRACULA_GRADIENT, gradientColor } from "../../lib/color"

type MetricProps = {
    icon: string
    value: Accessor<number>
}

const METRIC_SEGMENTS = 10

function segmentColor(index: number) {
    return gradientColor(DRACULA_GRADIENT, (index + 1) / METRIC_SEGMENTS)
}

function readFile(path: string): string {
    const [, bytes] = GLib.file_get_contents(path)
    return new TextDecoder().decode(bytes)
}


export function cpu() {
    let prevCpu = { idle: 0, total: 0 }
    return createPoll(0, 2000, () => {
        const line = readFile("/proc/stat").split("\n")[0]
        const fields = line.trim().split(/\s+/).slice(1).map(Number)
        const idle = fields[3] + fields[4]
        const total = fields.reduce((a, b) => a + b, 0)
        const deltaIdle = idle - prevCpu.idle
        const deltaTotal = total - prevCpu.total
        prevCpu = { idle, total }
        return deltaTotal > 0 ? Math.round((1 - deltaIdle / deltaTotal) * 100) : 0
    })
}

export function mem() {
    return createPoll(0, 2000, () => {
        const info = readFile("/proc/meminfo")
        const field = (key: string) => Number(info.match(new RegExp(`${key}:\\s+(\\d+)`))?.[1] ?? 0)
        const total = field("MemTotal")
        const available = field("MemAvailable")
        return total > 0 ? Math.round(((total - available) / total) * 100) : 0
    })
}

export function disk() {
    return createPoll(0, 30000, () => {
        const info = Gio.File.new_for_path("/")
            .query_filesystem_info(
                "filesystem::size,filesystem::free",
                null,
            )
        const size = info.get_attribute_uint64("filesystem::size")
        const free = info.get_attribute_uint64("filesystem::free")
        return size > 0 ? Math.round(((size - free) / size) * 100) : 0
    })
}



export function Metric({ icon, value }: MetricProps) {
    const filled = value.as((v) => Math.round((Math.max(0, Math.min(100, v)) / 100) * METRIC_SEGMENTS))
    const percentage = value.as((v) => `${Math.round(Math.max(0, Math.min(100, v)))}%`)

    return (
        <box class="metric" spacing={4}>
            <label class="metric-icon" label={icon} />
            <box class="metric-bar" spacing={2} valign={Gtk.Align.CENTER}>
                {Array.from({ length: METRIC_SEGMENTS }, (_, i) => {
                    const color = segmentColor(i)
                    return (
                        <box
                            class={filled.as((f) => `segment${i < f ? " filled" : ""}`)}
                            css={filled.as((f) => (i < f ? `background-color: ${color};` : ""))}
                            valign={Gtk.Align.CENTER}
                        />
                    )
                })}
            </box>
            <label class="metric-percentage" label={percentage} widthChars={4} xalign={1} />
        </box>
    )
}
