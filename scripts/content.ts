/** Reads a level's text file: "# German area | English area", "## German topic | English topic", then "German | English | Persian" lines. */
export function readContent(source: string): { areas: [string, string]; topics: [string, string]; de: string; en: string; fa: string }[] {
  let areas: [string, string] | undefined;
  let topics: [string, string] | undefined;
  return source.split("\n").flatMap((line, at) => {
    if (!line.trim()) return [];
    const parts = line.replace(/^##? /, "").split("|").map((p) => p.trim());
    if (line.startsWith("## ") && parts.length === 2) return (topics = parts as [string, string]), [];
    if (line.startsWith("# ") && parts.length === 2) return (areas = parts as [string, string]), (topics = undefined), [];
    const [de, en, fa] = parts;
    if (!areas || !topics || parts.length !== 3 || !de || !en || !fa) throw new Error(`content line ${at + 1}: ${line}`);
    return [{ areas, topics, de, en, fa }];
  });
}

/** topics.md by German subcategory name: the names of its category and itself, German then English. */
export function readTopics(source: string): Map<string, { areas: [string, string]; topics: [string, string]; levels: string }> {
  let areas: [string, string] = ["", ""];
  return new Map(source.split("\n").flatMap((line) => {
    const [de = "", en = "", levels = ""] = line.replace(/^(##|-) /, "").split("|").map((p) => p.trim());
    if (line.startsWith("## ")) areas = [de, en];
    return line.startsWith("- ") ? [[de, { areas, topics: [de, en] as [string, string], levels }] as const] : [];
  }));
}
