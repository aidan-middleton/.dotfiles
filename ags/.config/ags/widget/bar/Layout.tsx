import AstalHyprland from "gi://AstalHyprland?version=0.1"
import Gio from "gi://Gio?version=2.0"
import Gtk from "gi://Gtk?version=4.0"
import {createComputed, createState, onCleanup} from "gnim"
import {interval} from "ags/time"

const hypr = AstalHyprland.get_default()!
const LAYOUTS = ["dwindle", "master", "scrolling"]
const icons = Object.fromEntries(LAYOUTS.map((layout) => [
    layout,
    Gio.FileIcon.new(Gio.File.new_for_path(`${SRC}/icons/layout-${layout}-symbolic.svg`)),
]))
const unknownIcon = Gio.ThemedIcon.new("dialog-question-symbolic")

type WorkspaceLayout = {id: number, name: string, tiledLayout: string}

// Astal's callback API keeps socket I/O off GTK's main thread.
function request(message: string): Promise<string> {
    return new Promise((resolve, reject) => {
        hypr.message_async(message, (source, result) => {
            try {
                resolve(source!.message_finish(result))
            } catch (error) {
                reject(error)
            }
        })
    })
}

async function readWorkspace(): Promise<WorkspaceLayout> {
    const workspace = JSON.parse(await request("j/activeworkspace"))
    if (!Number.isSafeInteger(workspace.id) || workspace.id === 0 ||
        typeof workspace.name !== "string" ||
        typeof workspace.tiledLayout !== "string" || !workspace.tiledLayout) {
        throw new Error("Hyprland did not report an active workspace layout")
    }
    return workspace
}

export function LayoutWidget() {
    const [workspace, setWorkspace] = createState<WorkspaceLayout | null>(null)
    const [busy, setBusy] = createState(false)
    const [error, setError] = createState("")
    let revision = 0
    let disposed = false
    let readFailed = false

    function reportError(cause: unknown) {
        const message = String(cause)
        if (error() !== message) console.error(`Layout button: ${message}`)
        setError(message)
    }

    async function refresh() {
        if (disposed || busy()) return
        const currentRevision = ++revision
        try {
            const current = await readWorkspace()
            if (disposed || currentRevision !== revision) return
            const previous = workspace()
            if (previous?.id !== current.id || previous.name !== current.name ||
                previous.tiledLayout !== current.tiledLayout) {
                setWorkspace(current)
            }
            if (readFailed) setError("")
            readFailed = false
        } catch (cause) {
            if (disposed || currentRevision !== revision) return
            setWorkspace(null)
            readFailed = true
            reportError(cause)
        }
    }

    async function cycleLayout() {
        if (disposed || busy()) return
        setBusy(true)
        setError("")
        ++revision // Discard any read started before this click.
        try {
            const current = await readWorkspace()
            if (disposed) return
            // Resolve by ID so a focus change cannot redirect an in-flight click.
            // config_name also handles named, renamed and special workspaces.
            const reply = await request(`eval local ws = hl.get_workspace(${current.id})
                assert(ws and ws.id, "Workspace no longer exists")
                local next_layout = { dwindle = "master", master = "scrolling", scrolling = "dwindle" }
                hl.workspace_rule({ workspace = ws.config_name, layout = next_layout[ws.tiled_layout] or "dwindle" })
            `)
            if (reply.trim() !== "ok") throw new Error(reply.trim())
        } catch (cause) {
            if (!disposed) reportError(cause)
        } finally {
            if (!disposed) {
                setBusy(false)
                await refresh()
            }
        }
    }

    const focusSignal = hypr.connect("notify::focused-workspace", () => {
        setWorkspace(null)
        void refresh()
    })
    const eventSignal = hypr.connect("event", (_, event) => {
        if (["focusedmon", "activespecial", "configreloaded"].includes(event)) void refresh()
    })
    // Hyprland 0.56 has no IPC event for external workspace layout changes.
    const timer = interval(2000, () => void refresh())
    onCleanup(() => {
        disposed = true
        ++revision
        timer.cancel()
        hypr.disconnect(focusSignal)
        hypr.disconnect(eventSignal)
    })

    const tooltip = createComputed(() => {
        if (error()) return `Could not update workspace layout: ${error()}\nClick to retry`
        const current = workspace()
        if (!current) return "Reading active workspace layout…"
        const next = LAYOUTS[(LAYOUTS.indexOf(current.tiledLayout) + 1) % LAYOUTS.length]
        const title = (layout: string) => layout.charAt(0).toUpperCase() + layout.slice(1)
        return `Current layout: ${title(current.tiledLayout)}\nWorkspace: ${current.name}\nClick to switch to ${title(next)}`
    })

    return (
        <button class="layout" onClicked={() => void cycleLayout()}
                sensitive={busy.as((value) => !value)} tooltipText={tooltip}>
            <image
                gicon={workspace.as((current) => icons[current?.tiledLayout ?? ""] ?? unknownIcon)}
                pixelSize={16} halign={Gtk.Align.CENTER} valign={Gtk.Align.CENTER}
            />
        </button>
    )
}
