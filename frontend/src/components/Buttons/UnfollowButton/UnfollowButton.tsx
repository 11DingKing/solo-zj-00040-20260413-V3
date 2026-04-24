import React, { FC, ReactElement, useCallback, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import Button from "@material-ui/core/Button/Button";
import { useTranslation } from "react-i18next";
import CircularProgress from "@material-ui/core/CircularProgress";

import { useUnfollowButtonStyles } from "./UnfollowButtonStyles";
import UnfollowModal from "../../UnfollowModal/UnfollowModal";
import { processFollowRequest, unfollowUser } from "../../../store/ducks/user/actionCreators";
import { useModalWindow } from "../../../hook/useModalWindow";

interface UnfollowButtonProps {
    userId: number;
    isPrivateProfile: boolean;
    isFollower?: boolean;
    fullName: string;
    size?: "medium" | "large" | "small";
    isOpenUnfollowModal?: boolean;
}

const DEBOUNCE_DELAY = 300;

const UnfollowButton: FC<UnfollowButtonProps> = ({
    userId,
    isPrivateProfile,
    isFollower = true,
    fullName,
    size,
    isOpenUnfollowModal
}): ReactElement => {
    const classes = useUnfollowButtonStyles();
    const dispatch = useDispatch();
    const { t } = useTranslation();
    const [btnText, setBtnText] = useState<string>(t("FOLLOWING", { defaultValue: "Following" }));
    const [isLoading, setIsLoading] = useState(false);
    const processingRef = useRef(false);
    const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const { visibleModalWindow, onOpenModalWindow, onCloseModalWindow } = useModalWindow();

    const executeUnfollow = useCallback((): void => {
        if (processingRef.current) return;

        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }

        timeoutRef.current = setTimeout(() => {
            if (processingRef.current) return;

            processingRef.current = true;
            setIsLoading(true);

            try {
                if (isPrivateProfile && !isFollower) {
                    dispatch(processFollowRequest(userId));
                } else {
                    dispatch(unfollowUser({ userId }));
                }
            } finally {
                setTimeout(() => {
                    processingRef.current = false;
                    setIsLoading(false);
                }, 500);
            }
        }, DEBOUNCE_DELAY);
    }, [dispatch, userId, isPrivateProfile, isFollower]);

    const handleClickOpenUnfollowModal = (event: React.MouseEvent<HTMLButtonElement>): void => {
        event.preventDefault();
        onOpenModalWindow();
    };

    const handleUnfollow = (): void => {
        if (isPrivateProfile && !isFollower) {
            executeUnfollow();
        } else {
            executeUnfollow();
            onCloseModalWindow();
        }
    };

    return (
        <>
            <Button
                className={classes.containedButton}
                onClick={isOpenUnfollowModal ? handleClickOpenUnfollowModal : handleUnfollow}
                onMouseOver={() => setBtnText(t("UNFOLLOW", { defaultValue: "Unfollow" }))}
                onMouseLeave={() => setBtnText(t("FOLLOWING", { defaultValue: "Following" }))}
                color="primary"
                variant="contained"
                size={size}
                disabled={isLoading}
            >
                {isLoading ? <CircularProgress size={16} color="inherit" /> : btnText}
            </Button>
            <UnfollowModal
                fullName={fullName}
                visible={visibleModalWindow}
                onClose={onCloseModalWindow}
                handleUnfollow={handleUnfollow}
            />
        </>
    );
};

export default UnfollowButton;
