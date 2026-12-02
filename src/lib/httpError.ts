/** 서버가 오류 상태로 답했을 때. message 는 응답 본문(없으면 `HTTP <상태>`), status 는 HTTP 상태 */
export class HttpError extends Error {
    readonly status: number;
    constructor(status: number, message: string) {
        super(message);
        this.name = "HttpError";
        this.status = status;
    }
}
