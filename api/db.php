<?php

function getDB(){
    $db = new PDO('mysql:host=localhost;dbname=cinelog;charset=utf8mb4','root','');
    //Les erreurs SQL deviennent des exceptions
    $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    return $db;
}
