"use client";
import { useState } from "react";
import { art, avatars, byId } from "@/lib/catalog";
import { Art } from "@/components/art";
import { Action } from "./action";

type Frame = { id: string; name: string };
export function ProfileEditor({
  avatar,
  frame,
  available,
}: {
  avatar: string;
  frame: string;
  available: Frame[];
}) {
  const [chosen, setChosen] = useState(avatar),
    [selectedFrame, setFrame] = useState(frame);
  const actualFrame = available.some((f) => f.id === selectedFrame)
    ? selectedFrame
    : "plain";
  return (
    <div className="profile-editor">
      <fieldset>
        <legend>Аватар</legend>
        <div className="avatar-picker">
          {avatars.map((a) => (
            <button
              key={a}
              type="button"
              aria-label={byId[a].name}
              aria-pressed={chosen === a}
              onClick={() => setChosen(a)}
            >
              <Art src={art(byId[a])} />
            </button>
          ))}
        </div>
      </fieldset>
      <label>
        Рамка профиля
        <select value={actualFrame} onChange={(e) => setFrame(e.target.value)}>
          {available.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </select>
      </label>
      <Action
        key={chosen + "/" + actualFrame}
        variant="secondary"
        data={{ action: "profile", avatar: chosen, frame: actualFrame }}
        disabled={chosen === avatar && actualFrame === frame}
      >
        Сохранить оформление
      </Action>
    </div>
  );
}
