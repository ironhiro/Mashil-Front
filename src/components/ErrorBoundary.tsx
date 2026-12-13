import { Component, useState } from "react";
import type { ReactNode } from "react";
import { Alert, Box, Button, Stack, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";

interface Props {
    children: ReactNode;
    /** 바뀌면 다시 그려 본다 (경로). 다른 화면으로 옮기면 오류 화면이 남지 않게 */
    resetKey?: string;
    /** 테스트용. 기본은 새로고침 */
    onReload?: () => void;
}

/**
 * 화면을 그리다 난 오류를 받아 빈 화면 대신 안내를 보여 준다.
 * 가장 흔한 까닭은 화면 코드를 못 받은 것이다: 연결이 끊겼거나, 새 버전이 배포되어 열어 둔 앱이 찾는 예전 파일이 사라졌다.
 */
export class ErrorBoundary extends Component<Props, { failed: boolean }> {
    state = { failed: false };

    static getDerivedStateFromError() {
        return { failed: true };
    }

    componentDidCatch(error: unknown) {
        // React 가 잡은 오류는 전역 error 이벤트로 가지 않는다. Sentry 가 받도록 다시 알린다 (오래된 웹뷰에는 없는 함수)
        window.reportError?.(error);
    }

    componentDidUpdate(prev: Props) {
        if (this.state.failed && prev.resetKey !== this.props.resetKey) this.setState({ failed: false });
    }

    render() {
        if (!this.state.failed) return this.props.children;
        return <CrashScreen onReload={this.props.onReload ?? (() => window.location.reload())} />;
    }
}

function CrashScreen({ onReload }: { onReload: () => void }) {
    const { t } = useTranslation();
    const [checking, setChecking] = useState(false);
    const [offline, setOffline] = useState(false);

    // 못 받은 코드는 새로고침해야 다시 받는다. 끊긴 채로 새로고침하면 웹뷰의 오류 페이지로 넘어가므로 서버가 답할 때만 한다
    const retry = async () => {
        setChecking(true);
        setOffline(false);
        try {
            await fetch("/version.json", { cache: "no-store" });
            onReload();
        } catch {
            setOffline(true);
        } finally {
            setChecking(false);
        }
    };

    return (
        <Box sx={{ maxWidth: 480, mx: "auto", px: 2, py: 4 }}>
            <Typography component="h1" variant="h5" sx={{ mb: 1 }}>
                {t("crash.title")}
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                {t("crash.body")}
            </Typography>
            <Stack spacing={1}>
                {offline && <Alert severity="error">{t("errors.network")}</Alert>}
                <Button variant="contained" size="large" disabled={checking} onClick={() => void retry()}>
                    {t("common.retry")}
                </Button>
                <Button variant="outlined" size="large" href="/">
                    {t("common.backHome")}
                </Button>
            </Stack>
        </Box>
    );
}
