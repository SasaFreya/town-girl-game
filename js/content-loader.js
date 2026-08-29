/**
 * ContentLoader · 统一内容包加载器
 * 支持 songs / events / dances / characters / mixed
 */
import { isValidScene } from "./song-registry.js";
import { evaluateUnlocks } from "./growth-engine.js";
import { saveProfile, loadProfile } from "./profile.js";
import { evaluateRule } from "./condition-evaluator.js";

const ID_PATTERN = /^[a-z0-9_-]+$/;

export class ContentLoader {
  static detectType(pack) {
    if (pack.type) return pack.type;
    const types = [];
    if (pack.songs?.length) types.push("songs");
    if (pack.events?.length) types.push("events");
    if (pack.danceType || pack.dances?.length) types.push("dances");
    if (pack.character || pack.characters?.length) types.push("characters");
    if (pack.storyBeats?.length) types.push("beats");
    if (types.length > 1) return "mixed";
    return types[0] || "unknown";
  }

  static validate(pack) {
    if (!pack || typeof pack !== "object") return { ok: false, error: "不是有效 JSON 对象" };
    if (!pack.packId || !ID_PATTERN.test(pack.packId)) {
      return { ok: false, error: "缺少或无效 packId" };
    }
    if (!pack.title) return { ok: false, error: "缺少 title" };
    if (pack.version == null) pack.version = 1;

    const type = ContentLoader.detectType(pack);
    if (type === "unknown") {
      return { ok: false, error: "包内无 songs/events/dances/characters/storyBeats" };
    }

    for (const s of pack.songs || []) {
      const id = s.id || s.songId;
      if (!id || !s.title || !s.scene) {
        return { ok: false, error: `歌曲缺少 id/title/scene: ${id || "?"}` };
      }
      if (!ID_PATTERN.test(id)) return { ok: false, error: `歌曲 id 无效: ${id}` };
      if (!isValidScene(s.scene)) return { ok: false, error: `未知场景: ${s.scene}` };
    }

    for (const ev of pack.events || []) {
      const id = ev.eventId || ev.id;
      if (!id || !ev.title) return { ok: false, error: "事件缺少 eventId/title" };
    }

    for (const ch of pack.characters || (pack.character ? [pack.character] : [])) {
      if (!ch.id || !ch.name) return { ok: false, error: "角色缺少 id/name" };
    }

    return { ok: true, pack, type };
  }

  static ensureImports(profile) {
    if (!profile.imports) {
      profile.imports = {
        packs: [],
        beats: [],
        beatsSeen: [],
        events: [],
        characters: [],
        dances: [],
      };
    }
    for (const k of ["packs", "beats", "beatsSeen", "events", "characters", "dances"]) {
      if (!profile.imports[k]) profile.imports[k] = [];
    }
    return profile.imports;
  }

  static isPackLoaded(profile, packId) {
    return ContentLoader.ensureImports(profile).packs.some((p) => p.packId === packId);
  }

  static loadIntoProfile(profile, pack) {
    const v = ContentLoader.validate(pack);
    if (!v.ok) return v;

    const imports = ContentLoader.ensureImports(profile);
    if (imports.packs.some((p) => p.packId === pack.packId)) {
      return { ok: false, error: "该内容包已导入过" };
    }

    if (!profile.songs) profile.songs = { unlocked: ["free_warmup", "exam"], custom: [], history: [] };

    let added = { songs: 0, events: 0, dances: 0, characters: 0, beats: 0 };

    for (const song of pack.songs || []) {
      const id = song.id || song.songId;
      const unlock = song.unlock || song.unlockCondition?.rule || "start";
      profile.songs.custom.push({
        id,
        title: song.title,
        scene: song.scene,
        slot: song.slot || id,
        unlock: typeof unlock === "string" ? unlock : "start",
        intro: song.intro || "",
        tags: song.tags || (song.mood ? [song.mood] : []),
        mood: song.mood,
        lyrics: song.lyrics,
        source: "import",
        packId: pack.packId,
      });
      if (unlock === "start" || !unlock) profile.songs.unlocked.push(id);
      added.songs++;
    }

    for (const ev of pack.events || []) {
      imports.events.push({
        ...ev,
        eventId: ev.eventId || ev.id,
        packId: pack.packId,
      });
      added.events++;
    }

    for (const d of pack.dances || (pack.danceType ? [pack] : [])) {
      imports.dances.push({
        danceType: d.danceType || pack.danceType,
        sprites: d.sprites,
        framesPerVersion: d.framesPerVersion,
        unlockCondition: d.unlockCondition,
        packId: pack.packId,
      });
      added.dances++;
    }

    const chars = pack.characters || (pack.character ? [pack.character] : []);
    for (const ch of chars) {
      imports.characters.push({
        id: ch.id,
        name: ch.name,
        palette: ch.palette || { ink: "#b8dce4", accent: "#7eb8c4", hair: "short" },
        joinDanceCondition: ch.joinDanceCondition,
        dancePosition: ch.dancePosition,
        spriteSheet: ch.spriteSheet,
        packId: pack.packId,
      });
      added.characters++;
    }

    for (const b of pack.storyBeats || []) {
      imports.beats.push({ ...b, packId: pack.packId });
      added.beats++;
    }

    imports.packs.push({
      packId: pack.packId,
      title: pack.title,
      type: ContentLoader.detectType(pack),
      importedAt: new Date().toISOString(),
      ...added,
    });

    evaluateUnlocks(profile);
    saveProfile(profile);
    return { ok: true, type: v.type, added };
  }

  static loadFromJson(jsonString, profile = null) {
    let raw;
    try {
      raw = JSON.parse(jsonString);
    } catch {
      return { ok: false, error: "JSON 解析失败" };
    }
    const p = profile || loadProfile();
    if (!p) return { ok: false, error: "请先创建角色" };
    return ContentLoader.loadIntoProfile(p, raw);
  }

  static loadFromFile(file) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(ContentLoader.loadFromJson(reader.result));
      reader.onerror = () => resolve({ ok: false, error: "文件读取失败" });
      reader.readAsText(file);
    });
  }

  /** 扫描 official-content/index.json 并导入未加载的官方包 */
  static async scanOfficialPacks(profile = null) {
    const p = profile || loadProfile();
    if (!p) return { ok: false, error: "无档案" };

    let index;
    try {
      const res = await fetch("official-content/index.json");
      if (!res.ok) return { ok: true, loaded: 0, skipped: "no index" };
      index = await res.json();
    } catch {
      return { ok: true, loaded: 0, skipped: "fetch failed" };
    }

    let loaded = 0;
    for (const entry of index.packs || []) {
      if (ContentLoader.isPackLoaded(p, entry.packId)) continue;
      try {
        const res = await fetch(`official-content/${entry.path}`);
        if (!res.ok) continue;
        const pack = await res.json();
        const result = ContentLoader.loadIntoProfile(p, pack);
        if (result.ok) loaded++;
      } catch {
        /* skip broken pack */
      }
    }
    return { ok: true, loaded };
  }

  /** 从表单创建歌曲包并导入 */
  static createSongPack({ packId, title, author, song }) {
    return {
      packId: packId || `user-song-${Date.now()}`,
      version: 1,
      type: "songs",
      title: title || song.title,
      author: author || "玩家",
      songs: [
        {
          id: song.id,
          title: song.title,
          scene: song.scene,
          slot: song.slot || song.id,
          unlock: "start",
          intro: song.intro || "",
          mood: song.mood,
          tags: song.tags || (song.mood ? [song.mood] : ["我的歌单"]),
        },
      ],
    };
  }

  static listLoadedPacks(profile) {
    return ContentLoader.ensureImports(profile).packs;
  }

  static getUnlockedDances(profile) {
    const dances = profile.imports?.dances || [];
    return dances.filter((d) => !d.unlockCondition || evaluateRule(d.unlockCondition, profile));
  }
}

export default ContentLoader;
