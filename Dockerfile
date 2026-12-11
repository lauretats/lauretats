// renamed the file

FROM php:8.2-apache
RUN docker-php-ext-install pdo pdo_mysql
RUN a2enmod rewrite headers
COPY api/ /var/www/html/api/
EXPOSE 80