import AstalHyprland from "gi://AstalHyprland?version=0.1"
import AstalTray from "gi://AstalTray?version=0.1"
import AstalWp from "gi://AstalWp?version=0.1"
import GLib from "gi://GLib?version=2.0"
import Gio from "gi://Gio?version=2.0"
import GioUnix from "gi://GioUnix?version=2.0"
import Gtk from "gi://Gtk?version=4.0"
import app from "ags/gtk4/app"
import {Accessor} from "gnim"
import {Astal, Gdk} from "ags/gtk4"
import {For, createBinding, createComputed, createState} from "gnim"
import {createPoll} from "ags/time"

const cache = new Map<string, Gio.Icon>()
const hypr = AstalHyprland.get_default()!

const [urgentIds, setUrgentIds] = createState(new Set<number>())
const [bellIds, setBellIds] = createState(new Set<number>())

function focusWorkspace(id: number) {
    Gio.Subprocess.new(
        ["hyprctl", "dispatch", `hl.dsp.focus({ workspace = ${id} })`],
        Gio.SubprocessFlags.NONE,
    )
}

function findDesktopInfo(wmClass: string): GioUnix.DesktopAppInfo | null {
    const byWmClass = Gio.AppInfo.get_all().find(
        (info): info is GioUnix.DesktopAppInfo =>
            info instanceof GioUnix.DesktopAppInfo && info.get_startup_wm_class() === wmClass,
    )
    if (byWmClass) return byWmClass

    return GioUnix.DesktopAppInfo.new(`${wmClass}.desktop`)
}

function classIcon(wmClass: string): Gio.Icon {
    const cached = cache.get(wmClass)
    if (cached) return cached

    const icon =
        findDesktopInfo(wmClass)?.get_icon() ??
        Gio.ThemedIcon.new_from_names([wmClass, wmClass.toLowerCase(), "application-x-executable"])

    cache.set(wmClass, icon)
    return icon
}


function clearFlags(id: number) {
    setUrgentIds((s) => (s.has(id) ? new Set([...s].filter((i) => i !== id)) : s))
    setBellIds((s) => (s.has(id) ? new Set([...s].filter((i) => i !== id)) : s))
}


const workspaces = createBinding(hypr, "workspaces").as((list) =>
    [...list].sort((a, b) => a.id - b.id),
)

type MetricProps = {
    label: string
    value: Accessor<number> | number
    interactive?: boolean
    onChangeValue?: (value: number) => void
}

const decoder = new TextDecoder()

function readFile(path: string): string {
    const [, bytes] = GLib.file_get_contents(path)
    return decoder.decode(bytes)
}

let prevCpu = {idle: 0, total: 0}

const cpu = createPoll(0, 2000, () => {
    const line = readFile("/proc/stat").split("\n")[0]
    const fields = line.trim().split(/\s+/).slice(1).map(Number)
    const idle = fields[3] + fields[4]
    const total = fields.reduce((a, b) => a + b, 0)
    const deltaIdle = idle - prevCpu.idle
    const deltaTotal = total - prevCpu.total
    prevCpu = {idle, total}
    return deltaTotal > 0 ? Math.round((1 - deltaIdle / deltaTotal) * 100) : 0
})

const mem = createPoll(0, 2000, () => {
    const info = readFile("/proc/meminfo")
    const field = (key: string) => Number(info.match(new RegExp(`${key}:\\s+(\\d+)`))?.[1] ?? 0)
    const total = field("MemTotal")
    const available = field("MemAvailable")
    return total > 0 ? Math.round(((total - available) / total) * 100) : 0
})

const disk = createPoll(0, 30000, () => {
    const info = Gio.File.new_for_path("/")
        .query_filesystem_info(
            "filesystem::size,filesystem::free",
            null,
        )
    const size = info.get_attribute_uint64("filesystem::size")
    const free = info.get_attribute_uint64("filesystem::free")
    return size > 0 ? Math.round(((size - free) / size) * 100) : 0
})

const time = createPoll("", 1000, () =>
    GLib.DateTime.new_now_local().format("%I:%M:%S %p %b %d, %Y") ?? "",
)

const audio = AstalWp.get_default()!.audio
const volume = createBinding(audio, "defaultSpeaker", "volume").as((v) => Math.round(v * 100))

const tray = AstalTray.get_default()!
const trayItems = createBinding(tray, "items")

function TrayItem({item}: { item: AstalTray.TrayItem }) {
    return (
        <menubutton
            $={(self) => self.insert_action_group("dbusmenu", item.actionGroup)}
            tooltipMarkup={createBinding(item, "tooltipMarkup")}
            menuModel={item.menuModel}
        >
            <image gicon={createBinding(item, "gicon")} pixelSize={16}/>
        </menubutton>
    )
}

function WorkspaceButton({ws}: { ws: AstalHyprland.Workspace }) {
    const monitorActiveId = createBinding(ws, "monitor", "activeWorkspace", "id")
    const active = createComputed(() => monitorActiveId() === ws.id)
    const urgent = createComputed(() => urgentIds().has(ws.id))
    const bell = createComputed(() => bellIds().has(ws.id))
    const monitorId = createBinding(ws, "monitor", "id")
    const clients = createBinding(ws, "clients")
    const hasClients = createComputed(() => clients().length > 0)
    const className = createComputed(() =>
        ["workspace", active() ? "active" : "inactive", `ws${monitorId()}`].join(" "),
    )

    return (
        <button class={className} onClicked={() => focusWorkspace(ws.id)}>
            <box spacing={4}>
                <label class="urgent-icon" visible={urgent} label=""/>
                <label class="bell-icon" visible={bell} label=""/>
                <label label={createBinding(ws, "name")}/>
                <box class="clients" spacing={2} visible={hasClients}>
                    <For each={clients}>
                        {(client) => <image gicon={classIcon(client.class)} pixelSize={12}/>}
                    </For>
                </box>
            </box>
        </button>
    )
}

function Metric({label, value, interactive = false, onChangeValue}: MetricProps) {
    return (
        <box class="metric" spacing={6}>
            <box class="label">
                <label label={label}/>
            </box>
            <slider
                min={0}
                max={101}
                value={value}
                sensitive={interactive}
                widthRequest={60}
                heightRequest={12}
                onValueChanged={(self: Astal.Slider) => interactive && onChangeValue?.(self.value)}
            />
        </box>
    )
}

export default function Bar(gdkmonitor: Gdk.Monitor) {
    const {TOP, LEFT, RIGHT} = Astal.WindowAnchor

    return (
        <window
            visible
            name="bar"
            class="bar"
            gdkmonitor={gdkmonitor}
            exclusivity={Astal.Exclusivity.EXCLUSIVE}
            anchor={TOP | LEFT | RIGHT}
            application={app}
        >
            <centerbox cssName="centerbox">
                <box class="workspaces" $type="start" spacing={2}>
                    <For each={workspaces}>{(ws) => <WorkspaceButton ws={ws}/>}</For>
                </box>
                <box $type="center"/>
                <box class="sidestuff" $type="end" halign={Gtk.Align.END} spacing={10}>
                    <box class="tray" spacing={6}>
                        <For each={trayItems}>{(item) => <TrayItem item={item}/>}</For>
                    </box>
                    <Metric
                        label="VOL"
                        value={volume}
                        interactive
                        onChangeValue={(v) => {
                            audio.defaultSpeaker.volume = v / 100
                        }}
                    />
                    <Metric label="MEM" value={mem}/>
                    <Metric label="DSK" value={disk}/>
                    <Metric label="CPU" value={cpu}/>
                    <label label={time}/>
                </box>

            </centerbox>
        </window>
    )
}

hypr.connect("urgent", (_, client) => {
    const id = client?.workspace?.id
    if (id !== undefined && id !== hypr.focusedWorkspace?.id) {
        setUrgentIds((s) => new Set(s).add(id))
    }
})

hypr.connect("event", (_, name, data) => {
    if (name !== "bell") return
    const address = data.trim()
    if (!address) return
    const client = hypr.get_client(address.startsWith("0x") ? address : `0x${address}`)
    const id = client?.workspace?.id
    if (id !== undefined && id !== hypr.focusedWorkspace?.id) {
        setBellIds((s) => new Set(s).add(id))
    }
})

hypr.connect("notify::focused-workspace", () => {
    const id = hypr.focusedWorkspace?.id
    if (id !== undefined) clearFlags(id)
})
