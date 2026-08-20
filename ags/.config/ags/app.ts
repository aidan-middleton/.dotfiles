import app from "ags/gtk4/app"
import style from "./style.scss"
import Bar from "./widget/legacy-bar/Bar"

app.start({
  css: style,
  main() {
    const monitor = app.get_monitors()[0]
    if (monitor) Bar(monitor)
  },
})
