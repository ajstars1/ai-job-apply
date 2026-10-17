// ai-job-apply "classic" resume template.
// All content arrives as JSON through sys.inputs.resume and is inserted as plain text,
// never parsed as Typst markup, so resume text can't inject formatting or code.
#let data = json(bytes(sys.inputs.at("resume")))
#let opt(key) = data.at(key, default: none)

#set document(title: data.name + " - Resume", author: data.name)
#set page(paper: data.at("paper", default: "us-letter"), margin: (x: 0.5in, y: 0.42in))
#set text(font: ("Libertinus Serif", "New Computer Modern"), size: 10pt, lang: "en", hyphenate: false)
#set par(justify: false, leading: 0.48em, spacing: 0.6em)
#set list(indent: 0.6em, body-indent: 0.45em, spacing: 0.42em, marker: [•])
#show link: it => text(fill: rgb("#1e40af"), it)

#let section(title) = {
  v(6pt)
  block(
    width: 100%,
    stroke: (bottom: 0.5pt + rgb("#334155")),
    inset: (bottom: 2.5pt),
    below: 5pt,
    text(size: 10.5pt, weight: "bold", tracking: 0.6pt, upper(title)),
  )
}

#let entry(left-top, right-top, left-bottom: none, right-bottom: none) = {
  grid(
    columns: (1fr, auto),
    row-gutter: 3pt,
    text(weight: "bold", left-top), align(right, right-top),
    ..if left-bottom != none { (emph(left-bottom), align(right, emph(right-bottom))) } else { () },
  )
}

// ---------------------------------------------------------------- header
#align(center)[
  #text(size: 17pt, weight: "bold", tracking: 0.8pt, upper(data.name))
  #if opt("headline") != none { linebreak(); text(size: 10.5pt, data.headline) }
  #linebreak()
  #data.contact.join("  |  ")
  #if data.links.len() > 0 {
    linebreak()
    data.links.map(l => link(l.url, l.label)).join("  |  ")
  }
]

// --------------------------------------------------------------- summary
#if opt("summary") != none {
  section("Summary")
  data.summary.text
}

// ---------------------------------------------------------------- skills
#if opt("skills") != none and data.skills.len() > 0 {
  section("Technical Skills")
  for group in data.skills {
    [*#group.name:* #group.keywords.join(", ") \ ]
  }
}

// ------------------------------------------------------------ experience
#if data.experience.len() > 0 {
  section("Experience")
  for (i, job) in data.experience.enumerate() {
    if i > 0 { v(3pt) }
    entry(job.title, job.dates, left-bottom: job.org, right-bottom: job.at("location", default: ""))
    list(..job.bullets.map(b => b.text))
  }
}

// -------------------------------------------------------------- projects
#if opt("projects") != none and data.projects.len() > 0 {
  section("Selected Projects")
  list(..data.projects.map(p => {
    strong(p.name)
    if p.at("url", default: none) != none { [ (#link(p.url, p.url.replace(regex("^https?://(www\.)?"), "")))] }
    [: ]
    p.bullets.map(b => b.text).join(" ")
  }))
}

// ------------------------------------------------------------- education
#if opt("education") != none and data.education.len() > 0 {
  section("Education")
  for ed in data.education {
    entry(ed.title, ed.at("dates", default: ""), left-bottom: ed.at("org", default: none), right-bottom: ed.at("note", default: ""))
  }
}
