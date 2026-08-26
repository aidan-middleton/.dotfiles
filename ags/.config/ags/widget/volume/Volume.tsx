import AstalWp from "gi://AstalWp?version=0.1"
import Gio from "gi://Gio?version=2.0"
import Gtk from "gi://Gtk?version=4.0"
import Pango from "gi://Pango?version=1.0"
import {Accessor} from "gnim"
import {Astal} from "ags/gtk4"
import {For, createBinding, createComputed} from "gnim"
import {DRACULA_GRADIENT} from "../../lib/color"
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
const masterVolume = createBinding(audio, "defaultSpeaker", "volume").as((v) => Math.round(v * 100))
const masterMuted = createBinding(audio, "defaultSpeaker", "mute")
const masterIcon = createComputed(() => volumeIcon(masterVolume(), masterMuted()))
const masterAppIcon = Gio.ThemedIcon.new("audio-speakers")
const streams = createBinding(audio, "streams").as((list) => list ?? [])
const MIXER_TRACK_WIDTH = 220
const MIXER_TRACK_HEIGHT = 6
const MIXER_HANDLE_SIZE = 10
const MIXER_ROW_HEIGHT = Math.max(MIXER_TRACK_HEIGHT, MIXER_HANDLE_SIZE)
const MIXER_NAME_CHARS = 16



function volumeIcon(percent: number, muted: boolean): string {
    if (muted) return MUTE_ICON
    if (percent <= 0) return VOLUME_OFF_ICON
    if (percent < 50) return VOLUME_LOW_ICON
    return VOLUME_HIGH_ICON
}

function MixerChannel({appIcon, label, icon, value, muted, onChangeValue, onToggleMute}: MixerChannelProps) {
    const percentage = value.as((v) => `${Math.round(Math.max(0, Math.min(100, v)))}%`)
    const fillWidth = value.as((v) =>
        Math.max(0, Math.round((Math.max(0, Math.min(100, v)) / 100) * MIXER_TRACK_WIDTH)),
    )
    const fillCss = createComputed(() => {
        const opacity = muted() ? 0.35 : 1
        return [
            `background-image: linear-gradient(to right, ${DRACULA_GRADIENT.join(", ")});`,
            `background-size: ${MIXER_TRACK_WIDTH}px 100%;`,
            "background-repeat: no-repeat;",
            "background-position: left center;",
            `opacity: ${opacity};`,
        ].join(" ")
    })

    return (
        <box class="mixer-row" spacing={6}>
            <image class="mixer-app-icon" gicon={appIcon} pixelSize={14}/>
            <label
                class="mixer-label"
                label={label}
                halign={Gtk.Align.START}
                widthChars={MIXER_NAME_CHARS}
                maxWidthChars={MIXER_NAME_CHARS}
                ellipsize={Pango.EllipsizeMode.END}
            />
            <button class="mixer-icon-button" onClicked={onToggleMute}>
                <label class="mixer-icon" label={icon}/>
            </button>
            <overlay
                widthRequest={MIXER_TRACK_WIDTH}
                heightRequest={MIXER_ROW_HEIGHT}
                halign={Gtk.Align.START}
            >
                <box
                    class="mixer-track"
                    widthRequest={MIXER_TRACK_WIDTH}
                    heightRequest={MIXER_TRACK_HEIGHT}
                    valign={Gtk.Align.CENTER}
                />
                <box
                    $type="overlay"
                    class="mixer-fill"
                    widthRequest={fillWidth}
                    heightRequest={MIXER_TRACK_HEIGHT}
                    halign={Gtk.Align.START}
                    valign={Gtk.Align.CENTER}
                    css={fillCss}
                />
                <slider
                    $type="overlay"
                    class="mixer-slider-hit"
                    min={0}
                    max={101}
                    value={value}
                    sensitive
                    widthRequest={MIXER_TRACK_WIDTH}
                    heightRequest={MIXER_ROW_HEIGHT}
                    onValueChanged={(self: Astal.Slider) => onChangeValue(self.value)}
                />
            </overlay>
            <label class="mixer-percentage" label={percentage} widthChars={4} xalign={1}/>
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
                label="System"
                icon={masterIcon}
                value={masterVolume}
                muted={masterMuted}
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
    const percentage = masterVolume.as((v) => `${Math.round(Math.max(0, Math.min(100, v)))}%`)

    return (
        <menubutton class="metric volume">
            <box spacing={8}>
                <label class="metric-icon" label={masterIcon}/>
                <label class="metric-percentage" label={percentage} widthChars={4} xalign={1}/>
            </box>
            <popover hasArrow={false}>
                <VolumeMixer/>
            </popover>
        </menubutton>
    )
}

