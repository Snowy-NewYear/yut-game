// 나가기 버튼의 그림: 문틀에서 밖(오른쪽)을 가리키는 화살표 (얼음 썰매 시작 화면의 [나가기]와 같은 모양)
// 나가기 버튼은 모든 화면에서 오른쪽 위에 있어서, 왼쪽 화살표(←) 대신 이 그림을 쓴다 (사용자 결정 2026-12-20)
const EXIT = 'oooo..... o........ o....o... o.ooooooo o....o... o........ oooo.....'.split(' ')

export default function ExitIcon() {
  return (
    <svg className="exit-icon" viewBox="0 0 9 7" aria-hidden="true" shapeRendering="crispEdges">
      {EXIT.flatMap((row, y) =>
        [...row].map((ch, x) => (ch === 'o' ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" /> : null)),
      )}
    </svg>
  )
}
