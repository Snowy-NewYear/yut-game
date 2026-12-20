// 나가기 버튼의 그림: 문틀에서 밖(오른쪽)을 가리키는 화살표 (얼음 썰매 시작 화면의 [나가기]와 같은 모양)
// 나가기 버튼은 모든 화면에서 오른쪽 위에 있어서, 왼쪽 화살표(←) 대신 이 그림을 쓴다 (사용자 결정 2026-12-20)
// 화살촉은 꽉 찬 세모 (예전 세로 점 3개는 '+'를 늘린 것처럼 보였다, 수정 요청 2026-12-21).
// 크기는 예전과 같은 9×7: 얼음 썰매·떡국 만들기의 같은 그림도 이 줄만 바꾸면 통일된다
const EXIT = 'oooo..... o.....o.. o.....oo. o.ooooooo o.....oo. o.....o.. oooo.....'.split(' ')

export default function ExitIcon() {
  return (
    <svg className="exit-icon" viewBox="0 0 9 7" aria-hidden="true" shapeRendering="crispEdges">
      {EXIT.flatMap((row, y) =>
        [...row].map((ch, x) => (ch === 'o' ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" /> : null)),
      )}
    </svg>
  )
}
