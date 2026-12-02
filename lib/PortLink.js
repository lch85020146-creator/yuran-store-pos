'use client';

// 현재 접속 중인 호스트/포트를 그대로 따르도록 상대 경로를 사용한다.
// (localhost, PC의 LAN IP, 어떤 포트로 접속해도 동일하게 동작)
export function portUrl(path) {
  return path;
}

export function PortLink(props) {
  return <a href={props.href} style={props.style} className={props.className}>{props.children}</a>;
}
