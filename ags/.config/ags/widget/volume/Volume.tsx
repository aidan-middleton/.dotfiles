import AstalWp from "gi://AstalWp?version=0.1"
import Gio from "gi://Gio?version=2.0"
import Gtk from "gi://Gtk?version=4.0"
import Pango from "gi://Pango?version=1.0"
import {Accessor} from "gnim"
import {Astal} from "ags/gtk4"
import {For, createBinding, createComputed} from "gnim"
import {streamAppIcon} from "../../lib/icon"

type MixerChannelProps = {
    appIcon: Gio.Icon | Accessor<Gio.Icon>
    label: string | Accessor<string>
    icon: string | Accessor<string>
    value: Accessor<number>
    muted: Accessor<boolean>
    onChangeValue: (value: number) => void
    onToggleMute: () => void
}

const MUTE_ICON = "" // nf-fa-volume_xmark
const VOLUME_OFF_ICON = "" // nf-fa-volume_off
const VOLUME_LOW_ICON = "" // nf-fa-volume_low
const VOLUME_HIGH_ICON = "" // nf-fa-volume_high

const audio = AstalWp.get_default()!.audio

const defaultSpeaker = createBinding(audio, "defaultSpeaker")
const defaultVolume = createBinding(audio, "defaultSpeaker", "volume").as((v) => Math.round(v * 100))
const defaultMuted = createBinding(audio, "defaultSpeaker", "mute")
const defaultIcon = createComputed(() => volumeIcon(defaultVolume(), defaultMuted()))
const masterAppIcon = Gio.ThemedIcon.new("audio-speakers")
const streams = createBinding(audio, "streams").as((list) => list ?? [])

function volumeIcon(percent: number, muted: boolean): string {
    if (muted) {
        return MUTE_ICON
    }
    if (percent <= 0) {
        return VOLUME_OFF_ICON
    }
    if (percent < 50) {
        return VOLUME_LOW_ICON
    }
    return VOLUME_HIGH_ICON
}

function MixerChannel({appIcon, label, icon, value, onChangeValue, onToggleMute}: MixerChannelProps) {
    return (
        <box class="mixer-row" orientation={Gtk.Orientation.VERTICAL}>
            <box spacing={6}>
                <image class="mixer-app-icon" gicon={appIcon} pixelSize={14}/>
                <label
                    class="mixer-label"
                    label={label}
                    halign={Gtk.Align.START}
                    ellipsize={Pango.EllipsizeMode.END}
                />
            </box>
            <box spacing={6}>
                <button class="mixer-icon-button" onClicked={onToggleMute}>
                    <label class="mixer-icon" label={icon}/>
                </button>
                <slider class="mixer-slider" min={0} max={100} value={value}
                        onValueChanged={(self: Astal.Slider) => onChangeValue(self.value)}
                />
                <label class="mixer-percentage" widthChars={4} xalign={1}
                       label={value.as((v) => `${Math.round(Math.max(0, Math.min(100, v)))}%`)}
                />
            </box>
        </box>
    )
}

function StreamChannel({stream}: { stream: AstalWp.Stream }) {
    const value = createBinding(stream, "volume").as((v) => Math.round(v * 100))
    const muted = createBinding(stream, "mute")
    const description = createBinding(stream, "description").as((d) => d ?? "Unknown")
    const icon = createComputed(() => volumeIcon(value(), muted()))
    const appIcon = streamAppIcon(stream)

    return (
        <MixerChannel
            appIcon={appIcon}
            label={description}
            icon={icon}
            value={value}
            muted={muted}
            onChangeValue={(v) => {
                stream.volume = v / 100
            }}
            onToggleMute={() => {
                stream.mute = !stream.mute
            }}
        />
    )
}

function VolumeMixer() {
    return (
        <box class="volume-mixer" orientation={Gtk.Orientation.VERTICAL} spacing={2}>
            <MixerChannel
                appIcon={masterAppIcon}
                label="Output"
                icon={defaultIcon}
                value={defaultVolume}
                muted={defaultMuted}
                onChangeValue={(v) => {
                    audio.defaultSpeaker.volume = v / 100
                }}
                onToggleMute={() => {
                    audio.defaultSpeaker.mute = !audio.defaultSpeaker.mute
                }}
            />
            <For each={streams}>{(stream) => <StreamChannel stream={stream}/>}</For>
        </box>
    )
}

export function VolumeWidget() {
    const percentage = defaultVolume.as((v) => `${Math.round(Math.max(0, Math.min(100, v)))}%`)
    return (
        <menubutton class="metric volume">
            <box spacing={8}>
                <label class="metric-icon" label={defaultIcon}/>
                <label class="metric-percentage" label={percentage} widthChars={4} xalign={1}/>
            </box>
            <popover hasArrow={false}>
                <VolumeMixer/>
            </popover>
        </menubutton>
    )
}

