import React, { FC, ReactElement, useCallback, useRef, useState } from "react";
import Button from "@material-ui/core/Button/Button";
import { useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";
import CircularProgress from "@material-ui/core/CircularProgress";

import { useFollowButtonStyles } from "./FollowButtonStyles";
import { followUser, processFollowRequest } from "../../../store/ducks/user/actionCreators";

interface FollowButtonProps {
    userId: number;
    isPrivateProfile: boolean;
    size?: "medium" | "large" | "small";
}

const DEBOUNCE_DELAY = 300;

const FollowButton: FC<FollowButtonProps> = ({ userId, isPrivateProfile, size }): ReactElement => {
    const classes = useFollowButtonStyles();
    const dispatch = useDispatch();
    const { t } = useTranslation();
    const [isLoading, setIsLoading] = useState(false);
    const processingRef = useRef(false);
    const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const handleFollow = useCallback(
        (event: React.MouseEvent<HTMLButtonElement>): void => {
            event.preventDefault();

            if (processingRef.current) return;

            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }

            timeoutRef.current = setTimeout(() => {
                if (processingRef.current) return;

                processingRef.current = true;
                setIsLoading(true);

                try {
                    if (isPrivateProfile) {
                        dispatch(processFollowRequest(userId));
                    } else {
                        dispatch(followUser({ userId }));
                    }
                } finally {
                    setTimeout(() => {
                        processingRef.current = false;
                        setIsLoading(false);
                    }, 500);
                }
            }, DEBOUNCE_DELAY);
        },
        [dispatch, userId, isPrivateProfile]
    );

    return (
        <Button
            className={classes.outlinedButton}
            onClick={handleFollow}
            color="primary"
            variant="outlined"
            size={size}
            disabled={isLoading}
        >
            {isLoading ? <CircularProgress size={16} color="inherit" /> : t("FOLLOW", { defaultValue: "Follow" })}
        </Button>
    );
};

export default FollowButton;
