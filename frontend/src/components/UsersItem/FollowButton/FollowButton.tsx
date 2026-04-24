import React, { FC, ReactElement, useCallback, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import Button from "@material-ui/core/Button/Button";
import { useTranslation } from "react-i18next";
import CircularProgress from "@material-ui/core/CircularProgress";

import { followUser, processFollowRequest } from "../../../store/ducks/user/actionCreators";
import { useFollowButtonStyles } from "./FollowButtonStyles";
import { UserResponse } from "../../../types/user";

interface FollowButtonProps {
    user?: UserResponse;
}

const DEBOUNCE_DELAY = 300;

const FollowButton: FC<FollowButtonProps> = ({ user }): ReactElement => {
    const classes = useFollowButtonStyles();
    const dispatch = useDispatch();
    const { t } = useTranslation();
    const [isLoading, setIsLoading] = useState(false);
    const processingRef = useRef(false);
    const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const handleFollow = useCallback(
        (event: React.MouseEvent<HTMLButtonElement>): void => {
            event.preventDefault();

            if (!user || processingRef.current) return;

            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }

            timeoutRef.current = setTimeout(() => {
                if (processingRef.current) return;

                processingRef.current = true;
                setIsLoading(true);

                try {
                    if (user.isPrivateProfile) {
                        dispatch(processFollowRequest(user.id));
                    } else {
                        dispatch(followUser({ userId: user.id! }));
                    }
                } finally {
                    setTimeout(() => {
                        processingRef.current = false;
                        setIsLoading(false);
                    }, 500);
                }
            }, DEBOUNCE_DELAY);
        },
        [dispatch, user]
    );

    return (
        <Button
            className={classes.outlinedButton}
            onClick={handleFollow}
            color="primary"
            variant="outlined"
            size="small"
            disabled={isLoading}
        >
            {isLoading ? <CircularProgress size={14} color="inherit" /> : t("FOLLOW", { defaultValue: "Follow" })}
        </Button>
    );
};

export default FollowButton;
