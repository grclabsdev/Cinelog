-- Uma única lista "Top 10 da vida" por usuário (year é NULL, então o unique composto não basta).
CREATE UNIQUE INDEX "TopList_lifetime_user_key" ON "TopList"("userId") WHERE "type" = 'LIFETIME';
