
// const DRACULA_GRADIENT = ["#bd93f9", "#8be9fd", "#50fa7b", "#f1fa8c", "#ffb86c", "#ff5555"]
export const DRACULA_GRADIENT = ["#bd93f9", "#8be9fd", "#50fa7b", "#f1fa8c" ]

export function hexToRgb(hex: string): [number, number, number] {
    const n = parseInt(hex.slice(1), 16)
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export function rgbToHex([r, g, b]: [number, number, number]): string {
    return `#${[r, g, b].map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`
}

export function lerp(a: number, b: number, t: number) {
    return a + (b - a) * t
}

export function gradientColor(stops: string[], t: number): string {
    const scaled = Math.min(1, Math.max(0, t)) * (stops.length - 1)
    const i = Math.min(stops.length - 2, Math.floor(scaled))
    const localT = scaled - i
    const rgbA = hexToRgb(stops[i])
    const rgbB = hexToRgb(stops[i + 1])
    return rgbToHex([
        lerp(rgbA[0], rgbB[0], localT),
        lerp(rgbA[1], rgbB[1], localT),
        lerp(rgbA[2], rgbB[2], localT),
    ])
}
