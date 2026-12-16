import { createApp } from "vue";
import "./style.css";
import App, { initError } from "./app.vue";
import { buildPaperNoise } from "./utils/paper-view.ts";
import { initData } from "./data/json-tree.ts";
try {
    buildPaperNoise();
    initData();
} catch (error) {
    initError.value = error as Error;
}

createApp(App).mount("#app");
