"""Reads the editable Markdown files in knowledge/ into plain Python dicts.

File format:
    --- metadata block (title, category, version, updated, visibility, active, trust)
    ## Section title
    - key: value
    Summary paragraph(s).
    ### Subsection title
    Text.

Run `python knowledge.py` after editing to refresh the website's copy.
"""
import json
import re
from pathlib import Path

KNOWLEDGE_DIR = Path(__file__).parent / "knowledge"
FRONTEND_JSON = Path(__file__).parent.parent / "frontend" / "src" / "content" / "portfolio.json"
LIST_KEYS = {"tech", "topics", "skills", "keywords"}


def parse_file(path: Path) -> dict:
    text = path.read_text(encoding="utf-8")
    match = re.match(r"---\n(.*?)\n---\n(.*)", text, re.S)
    if not match:
        raise ValueError(f"{path.name}: missing --- metadata block")
    meta = dict(line.split(":", 1) for line in match[1].splitlines() if ":" in line)
    meta = {k.strip(): v.strip() for k, v in meta.items()}
    meta.setdefault("visibility", "public")
    meta.setdefault("active", "true")
    meta.setdefault("trust", "curated")

    sections = []
    for block in re.split(r"^## ", match[2], flags=re.M)[1:]:
        head, *subs = re.split(r"^### ", block, flags=re.M)
        lines = head.strip().splitlines()
        section = {"title": lines[0].strip(), "details": []}
        body = []
        for line in lines[1:]:
            field = re.match(r"- (\w+):(.*)", line)
            if field and not body:
                key, value = field[1], field[2].strip()
                section[key] = [v.strip() for v in value.split(",") if v.strip()] if key in LIST_KEYS else value
            elif line.strip() or body:
                body.append(line)
        section["summary"] = "\n".join(body).strip()
        for sub in subs:
            title, _, content = sub.partition("\n")
            section["details"].append({"title": title.strip(), "text": content.strip()})
        if not section.get("id"):
            raise ValueError(f"{path.name}: section '{section['title']}' needs an '- id:' line")
        sections.append(section)
    return {"file": path.name, "meta": meta, "sections": sections}


def load_documents(folder: Path = KNOWLEDGE_DIR) -> list[dict]:
    """Only public, active documents are ever returned."""
    docs = [parse_file(p) for p in sorted(folder.glob("*.md"))]
    return [d for d in docs if d["meta"]["visibility"] == "public" and d["meta"]["active"] == "true"]


def load_intents(folder: Path = KNOWLEDGE_DIR) -> dict:
    return json.loads((folder / "intents.json").read_text(encoding="utf-8"))


def website_content() -> dict:
    docs = load_documents()
    sections = [{**s, "category": d["meta"]["category"], "file": d["file"]} for d in docs for s in d["sections"]]
    return {"sections": sections, "intents": load_intents()}


if __name__ == "__main__":
    FRONTEND_JSON.parent.mkdir(parents=True, exist_ok=True)
    FRONTEND_JSON.write_text(json.dumps(website_content(), indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Wrote {FRONTEND_JSON}")
