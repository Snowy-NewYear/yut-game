// public 폴더에 넣어 둔 그림의 주소. 게임이 어느 폴더에 올라가도(상대 경로 빌드) 찾을 수 있게 앞에 기본 경로를 붙인다
export const asset = (path) => `${import.meta.env.BASE_URL}${path}`
