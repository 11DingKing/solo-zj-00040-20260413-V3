ALTER TABLE user_subscriptions
    ADD CONSTRAINT uk_user_subscriptions UNIQUE (subscriber_id, user_id);

ALTER TABLE user_follower_requests
    ADD CONSTRAINT uk_user_follower_requests UNIQUE (follower_id, user_id);
