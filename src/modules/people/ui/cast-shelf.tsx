import Link from "next/link";
import type { CreditRole } from "@/db/enums";
import { Shelf } from "@/ui/shelf";
import type { CastMember } from "../person";
import { Portrait } from "./portrait";

const roleNames: Record<CreditRole, string | null> = { actor: null, director: "Режиссёр", creator: "Автор сериала" };

export function CastShelf({ cast }: { cast: CastMember[] }) {
  if (cast.length === 0) return null;
  const has = (role: CreditRole) => cast.some((person) => person.roles.includes(role));
  const crew = has("director") ? "Режиссёр" : has("creator") ? "Авторы" : null;
  const title = !has("actor") ? (crew ?? "") : crew ? `${crew} и актёры` : "Актёры";

  return (
    <Shelf title={title}>
      {cast.map(({ slug, name, photoPath, roles, character }) => {
        const captions = [...roles.map((role) => roleNames[role]), character].filter(Boolean);
        return (
          <li key={slug} className="w-28 md:w-32">
            <Link href={`/person/${slug}`} className="group block rounded-frame text-center">
              <Portrait
                name={name}
                path={photoPath}
                sizes="128px"
                className="aspect-square rounded-full text-section transition duration-250 group-hover:brightness-110"
              />
              <h3 className="mt-3 line-clamp-2 text-caption font-semibold text-pretty">{name}</h3>
              {captions.length > 0 && <p className="mt-0.5 line-clamp-2 text-caption text-pretty text-text-2">{captions.join(", ")}</p>}
            </Link>
          </li>
        );
      })}
    </Shelf>
  );
}
