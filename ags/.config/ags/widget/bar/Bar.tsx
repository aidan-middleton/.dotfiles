import AstalHyprland from "gi://AstalHyprland?version=0.1"
import AstalTray from "gi://AstalTray?version=0.1"
import GLib from "gi://GLib?version=2.0"
import Gio from "gi://Gio?version=2.0"
import Gtk from "gi://Gtk?version=4.0"
import app from "ags/gtk4/app"
import {Astal, Gdk} from "ags/gtk4"
import {For, createBinding, createComputed, createState} from "gnim"
import {createPoll} from "ags/time"
import {classIcon} from "../../lib/icon"
import {VolumeWidget} from "../volume/Volume"
import {Metric, mem, cpu, disk} from "../metric/Metric"
import {LayoutWidget} from "./Layout"

const hypr = AstalHyprland.get_default()!

const [urgentIds, setUrgentIds] = createState(new Set<number>())
const [bellIds, setBellIds] = createState(new Set<number>())

function focusWorkspace(id: number) {
    Gio.Subprocess.new(
        ["hyprctl", "dispatch", `hl.dsp.focus({ workspace = ${id} })`],
        Gio.SubprocessFlags.NONE,
    )
}

function clearFlags(id: number) {
    setUrgentIds((s) => (s.has(id) ? new Set([...s].filter((i) => i !== id)) : s))
    setBellIds((s) => (s.has(id) ? new Set([...s].filter((i) => i !== id)) : s))
}

function time() {
    return createPoll("", 1000, () =>
        GLib.DateTime.new_now_local().format("%I:%M:%S %p %b %d, %Y") ?? "",
    )
}

const workspaces = createBinding(hypr, "workspaces").as((list) =>
    [...list].sort((a, b) => a.id - b.id),
)

const tray = AstalTray.get_default()!
const trayItems = createBinding(tray, "items")
const trayVisible = createComputed(() => trayItems().length > 0)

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
                <image class="urgent-icon" visible={urgent} iconName="dialog-warning-symbolic" pixelSize={12}/>
                <image class="bell-icon" visible={bell} iconName="preferences-system-notifications-symbolic" pixelSize={12}/>
                <label label={createBinding(ws, "name")}/>
                <box class="clients" spacing={2} visible={hasClients}>
                    <For each={clients}>
                        {(client) => <image gicon={createBinding(client, "class").as(classIcon)} pixelSize={12}/>}
                    </For>
                </box>
            </box>
        </button>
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
                <box $type="start" spacing={2}>
                    <LayoutWidget/>
                    <box class="workspaces" spacing={2}>
                        <For each={workspaces}>{(ws) => <WorkspaceButton ws={ws}/>}</For>
                    </box>
                </box>
                <box $type="center"/>
                <box class="sidestuff" $type="end" halign={Gtk.Align.END} spacing={2}>
                    <box class="tray" spacing={6} visible={trayVisible}>
                        <For each={trayItems}>{(item) => <TrayItem item={item}/>}</For>
                    </box>
                    <VolumeWidget/>
                    <Metric icon="" value={mem()}/>
                    <Metric icon="" value={cpu()}/>
                    <Metric icon="" value={disk()}/>
                    <box class="clock" spacing={4}>
                        <label class="clock-icon" label="" />
                        <label label={time()}/>
                    </box>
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
