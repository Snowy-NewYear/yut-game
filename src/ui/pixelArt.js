// 픽셀 그림을 만드는 공통 도우미 (2D 픽셀 그림체, 눈 내리는 한옥 마을 분위기)
// 그림은 "칸(픽셀)" 단위의 네모 목록으로 만든다: { x, y, w, h, c(CSS 이름) 또는 fill(색) }
// 화면 부품은 이 목록을 받아 네모를 그리기만 한다.

// 칸마다 색을 칠한 뒤, 같은 줄에서 같은 색이 이어지는 칸들을 네모 하나로 합친다 (그릴 네모 수를 줄이기 위해)
export function makeCanvas(w, h) {
  const cells = Array.from({ length: h }, () => new Array(w).fill(null))
  return {
    set(x, y, paint) {
      if (x >= 0 && y >= 0 && x < w && y < h) cells[y][x] = paint
    },
    rect(x, y, rw, rh, paint) {
      for (let j = y; j < y + rh; j++) for (let i = x; i < x + rw; i++) this.set(i, j, paint)
    },
    toPixels() {
      const pixels = []
      cells.forEach((row, y) => {
        let x = 0
        while (x < w) {
          const paint = row[x]
          let end = x + 1
          while (end < w && row[end] === paint) end++
          if (paint) pixels.push({ x, y, w: end - x, h: 1, ...(paint.startsWith('#') ? { fill: paint } : { c: paint }) })
          x = end
        }
      })
      return pixels
    },
  }
}

// 무늬를 늘 같은 자리에 찍기 위한 정해진 순서의 "무작위" 숫자
export function seeded(seed) {
  let s = seed
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648
    return s / 2147483648
  }
}
