import { cache } from "react";
import { getDb } from "@/db/client";
import { getTitle } from "../title";

/** Один запрос на страницу: он нужен и ей, и заголовку вкладки. */
export const loadTitle = cache((slug: string) => getTitle(getDb(), slug));
