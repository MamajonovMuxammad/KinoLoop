import { cache } from "react";
import { getDb } from "@/db/client";
import { getPerson } from "../person";

/** Один запрос на страницу: он нужен и ей, и заголовку вкладки. */
export const loadPerson = cache((slug: string) => getPerson(getDb(), slug));
