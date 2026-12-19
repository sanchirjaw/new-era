// Short preview loops of NeraV2's own AI films (public/films).
// Every frame here was made with AI by NeraV2 AI Studio.

export type Film = {
  slug: string
  title: string
  kind: "Кино" | "Үлгэр" | "Хошин" | "Шинэ жил" | "Вирал"
  line: string
  vertical?: boolean
}

export const FILMS: Film[] = [
  { slug: "chono", title: "Чоно", kind: "Кино", line: "Зудын шөнө хотонд хүү ганцаараа… тэгтэл шархадсан чонотой таарав." },
  { slug: "robot-malchin", title: "Робот малчин", kind: "Кино", line: "Цасан шуурганд малчин өвгөний төмөр нөхөр." },
  { slug: "tsahim-emee", title: "Цахим эмээ", kind: "Кино", line: "Эмээ гэртээ буцаж ирлээ. Гэхдээ бодит биш." },
  { slug: "mars-dahi-ger", title: "Марс дахь гэр", kind: "Кино", line: "Улаан гариг дээр барьсан анхны монгол гэр." },
  { slug: "suulchiin-hurgelt", title: "Сүүлчийн хүргэлт", kind: "Кино", line: "Агаар хордож, цэвэр ус хамгийн ховор зүйл болжээ." },
  { slug: "deer-uyiin-swag", title: "Дээр үеийн swag", kind: "Вирал", line: "Хотын залуус: swag. Миний өвөө: 🐎🕶️💍", vertical: true },
  { slug: "nogoon-gerel", title: "Ногоон гэрэл", kind: "Кино", line: "Утаатай өвлийн шөнө, нэг ширхэг ногоон нахиа." },
  { slug: "erkhii-mergen", title: "Эрхий мэргэн", kind: "Үлгэр", line: "Тэнгэрт долоон нар мандаж… Ганц хүн л үүнийг зогсоож чадна." },
  { slug: "neg-huwin-airag", title: "Нэг хувин айраг", kind: "Кино", line: "Эмээдээ айраг хүргэх жаахан хүүгийн зам." },
  { slug: "minus45", title: "−45°", kind: "Хошин", line: "Тагтан дээр гарахад бүх юм агаарт хөлдчихлөө… Аав майктайгаа л." },
  { slug: "terguun-shagnal", title: "Тэргүүн шагнал", kind: "Хошин", line: "Корпоративын хамгийн том шагнал… амьд хонь." },
  { slug: "ger-luugee", title: "Гэр лүүгээ", kind: "Шинэ жил", line: "Тоглоомын дэлгүүрийн цонхны цаана хүлээж буй мод морь." },
  { slug: "ovgon", title: "Өвлийн өвгөний шалгаруулалт", kind: "Шинэ жил", line: "Шинэ жилийн хошин богино кино." },
  { slug: "mandarin", title: "Сүүлчийн мандарин", kind: "Шинэ жил", line: "Эмээгийн мандарины төлөөх нууц ажиллагаа." },
]

/** Films that play in the opening reel, in order. */
export const REEL = ["chono", "robot-malchin", "tsahim-emee", "mars-dahi-ger", "suulchiin-hurgelt"]

export const film = (slug: string) => FILMS.find((f) => f.slug === slug)!
export const filmSrc = (slug: string) => `/films/${slug}.mp4`
export const filmPoster = (slug: string) => `/films/${slug}.jpg`
