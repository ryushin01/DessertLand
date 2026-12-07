// DSN(Sentry 프로젝트 주소)을 풀어 낸 결과의 모양입니다.
export type ParsedDsn = {
  publicKey: string;
  host: string;
  projectId: string;
  /** 이 프로젝트로 이벤트 묶음(envelope)을 보낼 주소입니다. */
  envelopeUrl: string;
};

/** https://<공개 키>@<호스트>/<프로젝트 ID> 형식의 DSN을 풉니다. 형식이 다르면 null입니다. */
export function parseDsn(dsn: string | undefined | null): ParsedDsn | null {
  // 값이 비어 있으면(DSN을 등록하지 않은 경우) 오류 보고를 하지 않도록 null을 돌려줍니다.
  if (!dsn) return null;
  try {
    // URL 클래스가 주소를 protocol, username, host, pathname 등으로 나눠 줍니다. 잘못된 주소면 예외가 납니다.
    const url = new URL(dsn);
    // 경로의 맨 마지막 조각이 프로젝트 ID입니다(filter(Boolean)은 빈 조각을 버립니다).
    const projectId = url.pathname.split("/").filter(Boolean).pop();
    // https가 아니거나, 공개 키가 없거나, 프로젝트 ID가 숫자가 아니면 올바른 DSN이 아닙니다.
    if (url.protocol !== "https:" || !url.username || !projectId || !/^\d+$/.test(projectId)) {
      return null;
    }
    // 프로젝트 ID 앞에 다른 경로가 붙어 있으면(자체 호스팅 등) 그 부분을 보존합니다.
    const prefix = url.pathname.slice(0, url.pathname.lastIndexOf(`/${projectId}`));
    return {
      publicKey: url.username,
      host: url.host,
      projectId,
      // 키는 주소에 넣을 수 있도록 encodeURIComponent로 안전하게 변환합니다.
      envelopeUrl: `https://${url.host}${prefix}/api/${projectId}/envelope/?sentry_version=7&sentry_key=${encodeURIComponent(url.username)}`,
    };
  } catch {
    // 주소 형식이 아예 틀려 new URL이 실패한 경우도 같은 방식으로 "사용 불가"로 처리합니다.
    return null;
  }
}
