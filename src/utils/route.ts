import type { Component } from "vue";
import PageIndex from "../pages/page-index.vue";
import PageNotFound from "../pages/page-not-found.vue";
import { makeTitle } from "./a-jump.ts";
import PageLearn from "../pages/page-learn.vue";

export type Route =
    | {
          type: "page";
          path: string | RegExp;
          component: Component;
          title: string | (() => string);
      }
    | {
          type: "redirect";
          path: string | RegExp;
          url: string;
      };

export const routeNotFound = {
    type: "page",
    path: "/404",
    requireLogin: false,
    component: PageNotFound,
    title: makeTitle("title.404"),
};

export const routes: Route[] = [
    routeNotFound as Route,
    {
        type: "page",
        path: "/",
        component: PageIndex,
        title: "刷题工具",
    },
    {
        type: "page",
        path: "/learn",
        component: PageLearn,
        title: makeTitle("做题"),
    },
];
