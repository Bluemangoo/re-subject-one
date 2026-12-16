import { createApp } from "vue";
import "./style.css";
import App from "./app.vue";
import { buildPaperNoise } from "./utils/paper-view.ts";
import { initData } from "./data/json-tree.ts";

buildPaperNoise();
initData()

createApp(App).mount("#app");
