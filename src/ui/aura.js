// 고를 수 있는 말 뒤에서 은은하게 빛나는 아우라의 색
// 말 색을 따르되, 노랑은 밝은 한지 위에서 묻히지 않게 호박색을 쓴다
import { PLAYER_COLORS } from '../rules/game.js'

// PLAYER_COLORS(빨강·파랑·초록·노랑)와 같은 순서
export const AURA_COLORS = ['#ff4a3d', '#2f9bff', '#2fae4e', '#f5a800']

// 플레이어 색(= 대기실 자리에서 정해진 받침대 색) → 아우라 색
// 차례 순서는 게임 시작 때 무작위로 섞이므로, 차례 번호가 아니라 플레이어 색으로 고른다
export const auraOf = (color) => AURA_COLORS[Math.max(0, PLAYER_COLORS.indexOf(color))]
