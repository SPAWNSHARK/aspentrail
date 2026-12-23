// SS Wayfarer • Media Nexus. One shared feed per channel, local map, no credentials.
window.createMediaNexus = function (THREE, tune) {
  'use strict';
  // Simplified Natural Earth 1:110m land, public domain. Plate carrée, 4 units/degree.
  const coastline = 'M482 680 479 684 455 681 482 680ZM83 678 75 679 65 674 75 674 83 678ZM539 672 544 674 547 680 518 684 503 683 525 672 539 672ZM235 654 245 654 239 656 230 655 235 654ZM218 654 224 655 211 654 218 654ZM324 648 335 650 311 648 324 648ZM446 644 445 649 436 650 423 649 420 647 432 645 433 638 439 636 446 644ZM486 617 472 619 469 622 472 625 457 632 473 643 477 655 463 661 438 667 411 667 425 672 408 674 408 677 419 681 481 690 487 693 521 687 549 688 557 685 606 681 601 677 577 678 577 673 650 661 657 658 658 656 654 655 658 653 679 645 690 647 693 644 719 647 751 640 763 643 774 640 828 642 848 639 855 634 875 639 938 623 966 632 976 630 996 632 999 637 991 641 996 643 992 647 999 649 1015 639 1031 638 1051 629 1067 629 1072 625 1079 629 1103 630 1119 629 1131 622 1145 628 1174 624 1199 629 1213 626 1259 625 1260 621 1270 628 1302 628 1315 634 1337 634 1366 642 1405 647 1397 655 1384 658 1374 665 1374 668 1379 673 1388 675 1367 677 1359 684 1398 695 1440 699 1440 720 0 720 0 699 4 697 22 698 40 696 88 701 148 700 148 698 106 695 109 688 93 684 117 685 134 681 122 677 99 676 88 672 87 668 115 670 136 666 135 662 179 657 236 658 264 655 271 659 290 661 320 659 310 656 305 650 335 654 360 653 363 650 394 655 399 653 420 655 451 650 446 639 450 633 449 629 468 619 491 614 486 617ZM449 575 460 579 443 582 421 571 436 576 443 570 449 575ZM486 564 488 568 475 567 486 564ZM1001 559 995 559 996 555 1002 556 1001 559ZM1302 523 1313 524 1312 533 1304 534 1299 525 1302 523ZM1412 524 1417 525 1411 533 1412 535 1406 537 1402 544 1397 547 1387 545 1388 540 1402 532 1408 524 1412 524ZM1418 505 1427 512 1434 511 1432 517 1429 517 1421 527 1419 525 1420 520 1415 518 1419 510 1411 498 1417 501 1418 505ZM1388 449 1382 447 1376 440 1388 449ZM1433 429 1434 433 1430 433 1433 429ZM1437 427 1434 427 1440 424 1437 427ZM1388 420 1389 423 1387 419 1388 420ZM920 414 922 423 919 423 908 460 902 462 896 460 893 448 897 440 896 430 898 425 911 418 917 408 920 414ZM1294 415 1301 420 1306 436 1315 442 1319 449 1323 450 1333 464 1334 472 1332 487 1321 503 1320 510 1305 516 1300 514 1300 512 1294 515 1283 512 1278 505 1272 502 1273 498 1267 501 1271 492 1264 500 1257 490 1245 486 1225 489 1217 492 1215 496 1200 496 1192 500 1180 497 1183 486 1173 464 1175 466 1174 462 1177 465 1174 458 1177 447 1177 450 1187 443 1203 439 1212 426 1215 428 1214 426 1223 417 1228 415 1238 420 1242 410 1250 408 1247 405 1249 405 1261 409 1266 407 1268 409 1262 420 1281 431 1285 426 1290 403 1294 415ZM1368 402 1367 403 1365 401 1368 402ZM1203 401 1196 398 1200 397 1203 401ZM1218 401 1214 401 1220 395 1229 394 1218 401ZM1192 392 1197 395 1187 396 1192 392ZM1212 392 1211 395 1200 395 1212 392ZM1154 387 1163 386 1183 393 1178 395 1141 387 1144 384 1154 387ZM1259 385 1257 388 1258 382 1259 385ZM1328 382 1321 385 1313 383 1321 380 1323 382 1326 377 1329 377 1328 382ZM1242 372 1243 375 1232 374 1233 371 1242 372ZM1333 378 1323 371 1329 373 1333 378ZM1257 365 1258 371 1262 373 1265 369 1273 367 1298 375 1304 382 1311 384 1309 390 1323 402 1312 401 1304 392 1299 391 1291 397 1277 392 1270 394 1275 389 1272 382 1255 374 1252 376 1248 371 1255 369 1249 369 1242 364 1250 361 1257 365ZM1221 354 1215 359 1201 359 1204 366 1213 362 1206 368 1213 381 1209 381 1211 378 1206 378 1204 371 1201 372 1202 382 1197 382 1198 374 1195 371 1200 358 1204 355 1212 356 1221 354ZM1235 355 1232 364 1230 356 1232 351 1235 355ZM1143 383 1139 383 1130 377 1101 338 1110 339 1123 352 1127 352 1135 360 1134 363 1144 372 1143 383ZM1192 353 1196 356 1191 357 1185 376 1161 372 1156 362 1159 352 1165 353 1165 349 1172 348 1187 332 1197 338 1189 347 1192 353ZM1226 326 1226 331 1225 335 1223 331 1221 333 1222 338 1217 335 1214 329 1208 331 1214 325 1215 327 1222 324 1222 321 1226 326ZM1045 335 1041 336 1039 333 1041 321 1047 330 1045 335ZM476 320 472 320 476 316 476 320ZM1216 319 1212 324 1210 321 1212 316 1214 316 1213 319 1216 315 1216 319ZM1194 323 1189 327 1198 315 1199 318 1194 323ZM1208 312 1212 314 1208 318 1208 312ZM1222 311 1223 316 1220 315 1219 319 1217 310 1222 311ZM1206 308 1205 311 1201 306 1206 308ZM1205 286 1209 286 1210 292 1207 296 1207 303 1216 305 1216 310 1212 306 1203 305 1204 302 1200 300 1200 295 1201 296 1203 286 1205 286ZM412 289 407 287 415 288 412 289ZM430 281 440 281 447 286 437 286 434 290 422 287 431 285 426 281 430 281ZM1161 285 1155 286 1155 283 1163 280 1161 285ZM98 284 97 279 101 282 98 284ZM401 269 423 279 409 281 412 278 405 274 391 270 393 269 380 272 391 267 401 269ZM410 265 406 262 407 259 410 265ZM1205 269 1203 272 1200 266 1206 259 1208 260 1205 269ZM412 254 411 256 409 252 412 254ZM1259 223 1257 227 1249 228 1252 224 1259 223ZM858 217 852 222 849 220 858 217ZM815 217 825 219 819 220 815 217ZM782 207 780 214 770 210 770 207 782 207ZM757 195 759 203 755 204 753 196 757 195ZM1284 211 1281 219 1269 222 1263 226 1260 222 1244 224 1248 227 1245 234 1241 234 1242 231 1238 227 1250 218 1263 218 1267 211 1270 213 1278 207 1280 198 1285 194 1288 203 1284 211ZM758 191 757 194 754 191 758 188 758 191ZM1296 183 1301 182 1302 187 1296 188 1293 192 1286 189 1284 194 1280 194 1279 190 1286 186 1288 178 1296 183ZM465 174 472 174 469 176 462 173 465 174ZM226 166 217 165 208 160 207 157 217 159 226 166ZM495 157 493 161 506 163 505 166 508 165 509 170 508 173 503 173 503 169 498 172 496 172 499 170 495 169 483 170 483 166 491 157 498 154 495 157ZM189 144 193 144 192 148 195 151 188 146 187 143 189 144ZM1295 157 1299 164 1293 163 1290 169 1294 175 1291 173 1288 176 1289 156 1286 152 1287 147 1290 145 1289 143 1291 143 1295 157ZM693 151 680 153 683 149 681 144 693 139 697 142 693 151ZM771 138 768 141 764 137 769 136 771 138ZM108 132 104 133 101 130 111 130 108 132ZM708 125 704 130 712 129 708 136 712 136 722 148 727 149 724 153 726 155 699 160 697 159 706 154 699 152 703 151 702 146 708 146 708 144 701 141 700 137 698 139 695 133 700 125 708 125ZM403 111 401 113 399 112 403 111ZM379 97 400 105 388 104 378 108 377 105 371 106 375 104 376 97 379 97ZM662 94 661 97 666 99 645 106 629 104 633 102 624 100 631 98 623 98 631 94 638 97 662 94ZM417 91 411 90 413 87 420 88 417 91ZM20 94 33 92 40 96 30 98 28 103 7 98 5 96 0 97 2 98 0 100 0 84 20 91 20 94ZM337 84 321 82 327 79 337 84ZM1440 77 1435 76 1440 74 1440 77ZM5 76 0 77 0 74 10 75 5 76ZM358 82 358 86 363 83 368 86 367 89 371 91 378 85 378 80 390 81 395 83 392 87 395 90 387 94 377 94 371 101 347 112 343 116 341 124 347 125 351 132 356 131 380 139 391 139 392 147 400 155 406 150 401 141 414 134 406 125 411 121 408 111 425 110 435 115 442 116 443 124 449 127 462 119 474 132 473 135 491 141 497 147 497 151 480 159 454 159 436 173 445 167 460 163 463 165 460 168 462 175 474 176 478 172 481 176 459 186 456 186 455 182 462 179 451 179 437 188 440 193 425 196 432 196 424 197 420 204 418 202 420 206 416 211 415 203 415 208 412 207 415 208 417 218 395 234 400 252 398 259 393 257 388 244 384 240 380 241 374 238 363 239 363 243 359 244 345 241 334 247 331 250 329 270 335 283 342 287 352 285 357 283 359 276 372 274 364 296 380 296 386 299 385 316 394 325 402 322 413 325 420 316 426 315 433 310 435 312 432 314 433 324 436 321 434 316 439 314 440 311 447 318 460 320 472 317 469 318 470 320 477 322 477 326 484 328 491 336 504 337 515 343 520 353 518 360 526 361 526 365 529 362 540 366 542 371 560 371 571 379 578 381 581 389 579 396 565 412 563 431 556 448 552 452 541 453 529 460 526 464 524 475 505 498 495 499 486 496 493 508 489 513 483 515 471 515 471 523 469 524 460 524 460 528 466 530 459 534 458 540 451 542 450 545 457 549 456 553 443 563 447 569 437 572 436 575 420 569 418 555 423 548 417 547 423 536 427 538 429 530 426 528 425 533 423 533 427 517 426 509 434 490 439 439 439 433 434 429 416 419 401 389 395 385 394 379 401 371 396 369 396 364 400 357 405 354 411 345 407 327 402 324 398 328 400 330 396 331 396 329 386 326 380 320 380 322 377 320 377 316 370 307 355 304 341 295 334 297 306 287 298 280 299 274 296 269 271 244 267 235 261 233 261 239 282 267 280 269 271 261 271 256 260 249 263 246 258 242 251 228 238 222 222 199 224 178 221 167 228 168 230 172 229 164 210 157 209 151 203 149 184 128 132 116 127 117 128 120 113 123 118 115 104 123 107 125 103 127 86 136 61 142 89 130 92 124 72 125 73 121 65 121 56 114 62 107 77 105 74 102 77 101 60 102 48 97 62 94 73 96 53 87 72 79 94 75 174 84 201 79 204 81 207 78 217 82 222 79 223 82 234 81 264 86 259 88 280 88 284 90 289 88 285 87 287 85 295 85 314 89 326 89 326 86 329 86 336 87 335 91 343 84 334 80 334 75 339 72 354 79 350 81 358 82ZM263 68 261 69 280 68 287 73 289 72 286 68 294 68 298 69 302 76 316 82 309 82 310 85 296 83 267 86 251 80 270 79 248 78 246 76 256 75 242 74 249 69 263 68ZM302 66 298 69 292 66 302 66ZM415 68 402 69 396 67 408 65 415 68ZM374 67 377 70 381 67 391 65 398 69 397 72 409 69 424 75 431 74 445 78 452 83 445 85 473 93 464 100 453 94 448 95 447 97 459 102 461 106 460 109 445 105 455 112 436 108 421 101 409 103 406 102 408 99 424 98 423 97 429 91 428 89 404 79 380 80 365 78 362 77 366 75 360 75 359 71 362 67 377 65 374 67ZM319 65 330 65 328 68 334 70 333 73 323 75 310 70 318 69 314 67 319 65ZM1294 67 1279 67 1288 65 1294 67ZM347 69 338 72 336 66 342 63 358 65 347 69ZM238 74 228 76 216 73 224 65 220 63 250 63 258 66 243 70 238 74ZM346 60 333 60 341 57 346 60ZM1300 58 1297 61 1276 62 1268 59 1275 55 1300 58ZM326 53 329 55 327 60 310 58 310 55 326 53ZM287 55 297 58 271 62 265 61 273 59 249 59 258 54 284 58 278 54 282 53 287 55ZM950 77 935 77 926 72 938 65 934 65 944 61 943 60 965 55 995 54 954 63 942 71 942 74 950 77ZM341 52 354 53 363 58 395 57 401 60 361 62 350 61 344 55 332 53 341 52ZM255 49 252 54 229 56 244 50 255 49ZM1148 52 1177 57 1158 63 1172 64 1174 67 1182 65 1213 68 1213 65 1228 66 1234 68 1236 70 1234 72 1245 77 1249 73 1279 74 1277 70 1282 69 1318 71 1332 77 1356 77 1359 78 1359 81 1364 82 1391 82 1398 85 1403 84 1400 81 1402 80 1423 80 1440 84 1440 100 1430 102 1437 108 1437 111 1415 113 1401 120 1396 118 1374 121 1368 127 1373 130 1372 135 1369 136 1367 139 1368 141 1361 143 1360 147 1354 148 1353 152 1347 156 1342 138 1344 133 1347 129 1353 128 1375 115 1378 110 1360 118 1357 113 1347 114 1337 121 1340 123 1325 125 1325 122 1319 121 1289 124 1261 141 1273 145 1280 143 1285 148 1286 151 1280 166 1273 175 1259 186 1254 189 1249 187 1230 201 1238 213 1236 220 1226 222 1224 213 1227 212 1219 208 1221 202 1217 200 1204 204 1209 198 1207 196 1192 203 1190 205 1196 210 1209 210 1210 212 1204 213 1197 220 1201 223 1208 233 1205 237 1208 241 1207 247 1195 262 1184 269 1163 274 1162 279 1160 279 1159 274 1154 273 1144 281 1143 284 1156 299 1157 306 1157 313 1141 326 1140 320 1134 317 1130 311 1123 309 1124 306 1120 306 1117 323 1132 338 1137 355 1126 349 1120 334 1114 326 1113 329 1115 314 1109 292 1101 297 1097 296 1097 287 1086 269 1082 269 1081 273 1068 274 1066 279 1049 294 1041 296 1039 319 1030 328 1014 296 1011 275 1002 276 997 272 997 269 985 258 966 260 950 257 946 251 939 254 926 249 920 239 912 240 923 261 924 256 926 257 927 264 936 264 945 254 947 263 955 266 959 271 951 279 951 284 941 291 930 294 929 298 915 304 894 309 891 293 877 275 874 265 859 248 860 242 856 249 850 241 863 264 862 268 867 272 870 286 877 296 893 310 891 313 898 318 924 312 924 317 911 343 881 370 877 379 875 386 878 387 877 394 882 403 883 419 878 427 859 439 862 455 850 463 849 475 833 491 823 496 810 495 798 499 794 497 793 487 781 468 777 448 767 432 767 423 775 403 768 380 755 364 759 348 758 345 754 341 744 343 737 335 727 335 712 341 701 339 690 343 684 341 670 331 661 316 654 311 650 301 654 295 655 288 652 272 662 255 682 240 683 230 692 224 696 217 711 219 726 214 758 211 764 212 761 225 796 239 800 236 801 231 806 229 836 237 844 234 855 236 864 221 865 213 850 216 831 213 825 207 827 204 825 202 829 198 835 198 837 195 845 196 854 192 873 196 881 196 887 192 867 179 876 171 860 175 865 180 856 183 850 179 853 176 843 174 835 180 831 190 835 196 825 199 820 196 815 197 818 199 816 200 811 199 816 209 812 208 813 214 810 214 798 199 798 193 773 177 769 178 770 184 794 199 787 198 786 201 788 204 784 208 782 200 756 183 746 187 732 188 732 192 723 196 719 203 720 205 711 213 703 213 698 216 694 212 684 213 685 207 682 205 685 197 682 188 688 185 712 186 714 184 715 176 702 168 702 165 714 165 712 161 716 163 725 159 727 156 735 154 739 148 752 146 755 144 752 138 754 132 762 129 761 132 764 134 759 138 764 144 770 142 776 145 790 141 799 142 805 139 806 130 810 129 816 132 818 126 813 123 836 120 832 118 811 121 805 117 806 107 822 100 816 96 809 97 805 100 805 102 791 109 788 115 795 120 787 125 784 136 772 139 761 122 754 127 743 126 740 112 762 102 779 89 797 81 812 79 818 76 833 75 845 78 840 79 844 82 866 84 884 90 885 93 874 96 853 93 859 96 860 102 868 105 866 101 869 99 878 102 882 101 879 98 888 94 896 96 898 93 894 86 905 87 907 89 902 90 902 92 905 93 935 85 938 85 934 87 955 84 960 87 964 84 960 82 962 81 994 88 997 86 988 82 987 76 997 69 1010 69 1007 74 1011 78 1010 84 1015 86 1005 95 1010 95 1020 89 1018 87 1020 84 1014 81 1018 77 1012 74 1020 72 1019 69 1023 71 1021 75 1025 75 1024 73 1030 71 1046 73 1042 65 1067 64 1064 62 1069 60 1123 54 1137 49 1144 51 1139 51 1148 52ZM916 195 922 199 918 199 915 205 917 210 923 213 935 212 936 204 931 200 932 196 939 196 935 192 931 195 930 189 925 187 921 182 932 179 932 173 916 174 907 182 916 195ZM819 49 803 49 806 48 803 47 812 46 819 49ZM337 48 328 48 325 45 338 46 337 48ZM320 47 321 48 299 46 303 45 298 43 320 47ZM1140 47 1118 48 1128 43 1141 45 1140 47ZM793 41 806 44 796 46 788 53 784 53 775 50 779 49 762 41 793 41ZM822 38 830 40 812 42 789 39 822 38ZM925 38 910 40 899 38 925 38ZM1120 44 1100 44 1085 39 1104 35 1121 41 1120 44ZM372 41 377 43 357 47 348 47 344 45 347 42 333 39 343 36 341 35 350 35 372 41ZM446 28 473 29 449 34 458 34 435 41 412 43 418 43 415 44 418 46 401 51 408 53 398 55 362 54 362 52 369 51 367 48 380 50 368 47 380 43 372 39 393 38 370 38 354 32 403 27 446 28ZM612 26 637 29 592 31 632 33 627 35 657 32 671 35 640 39 649 39 641 45 641 49 646 52 633 53 641 56 642 59 637 59 643 63 634 63 638 65 637 66 626 67 631 71 621 71 631 74 633 77 626 78 618 74 619 77 615 79 631 79 609 86 593 88 583 93 561 98 555 106 549 109 550 112 546 120 527 117 513 105 504 91 508 87 514 85 517 80 501 82 503 77 514 78 497 73 501 70 486 58 446 56 434 52 453 50 427 48 457 42 459 41 448 40 471 35 469 33 518 30 542 33 533 29 566 26 612 26Z';
  const coast=new Path2D(coastline);
  const cyan = '#cdff36', gold = '#ffc15a', white = '#f6fff0';
  const map = {label:'World map', glow:cyan, source:'Natural Earth', rows:[]};
  const channels = [map];
  const clock = t => new Date(t).toISOString().slice(11,16) + ' UTC';
  const row = (title, link, point, metric, at) => ({title, link, point, metric, at});
  function feed(label, glow, source, home, url, minutes, parse) {
    channels.push({label, glow, source, home, url, interval:minutes*60000, parse, rows:[], state:'Connecting', due:0});
  }
  const news = 'https://feeds.bbci.co.uk/news/world/rss.xml';
  feed('World wire', '#badfa0', 'BBC via RSS2JSON', 'https://www.bbc.com/news/world',
    'https://api.rss2json.com/v1/api.json?rss_url='+encodeURIComponent(news), 10,
    d => d.items.map(a => row(a.title,a.link,null,null,dateOf(a.pubDate.replace(' ','T')+'Z'))));
  feed('Conflict reports', '#ffac60', 'GDELT • news coverage', 'https://www.gdeltproject.org/',
    'https://api.gdeltproject.org/api/v2/doc/doc?query=%28ceasefire%20OR%20airstrike%20OR%20fighting%29%20sourcelang%3Aenglish&mode=artlist&format=json&sort=datedesc&timespan=24h&maxrecords=15', 15,
    d => d.articles.map(a => row(a.title,a.url,null,null,dateOf(a.seendate))));
  feed('Exchange rates', '#90df93', 'Frankfurter • daily', 'https://frankfurter.dev/',
    'https://api.frankfurter.dev/v1/latest?base=USD&symbols=EUR,GBP,JPY,CHF,CAD,AUD', 60,
    d => Object.entries(d.rates).map(([k,v]) => row('USD / '+k+'    '+v+'    '+d.date)));
  feed('Crypto spot', gold, 'Coinbase • USD', 'https://www.coinbase.com/explore',
    'https://api.coinbase.com/v2/exchange-rates?currency=USD', 5,
    d => ['BTC','ETH','SOL','LTC','XRP'].filter(k=>+d.data.rates[k]>0).map(k =>
      row(k+'    $'+(1/d.data.rates[k]).toLocaleString('en-US',{maximumFractionDigits:4}))));
  feed('Earthquakes', '#ffc35c', 'USGS • M2.5+ / 24 h', 'https://earthquake.usgs.gov/earthquakes/map/',
    'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson', 5,
    d => d.features.map(f => row('M'+f.properties.mag+'   '+f.properties.place+' · '+clock(f.properties.time), f.properties.url, f.geometry.coordinates,f.properties.mag,f.properties.time)));
  feed('Natural hazards', '#f98a53', 'NASA EONET • open', 'https://eonet.gsfc.nasa.gov/',
    'https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=80', 15,
    d => d.events.map(e => {
      const g = e.geometry[e.geometry.length-1];
      return row(e.title,e.sources[0]?.url,g?.type==='Point' ? g.coordinates : null,null,dateOf(g?.date));
    }));
  feed('Air traffic', '#b2eb81', 'Airplanes.live • Denver 50 NM', 'https://globe.airplanes.live/',
    'https://api.airplanes.live/v2/point/39.86/-104.67/50', 2,
    d => d.ac.filter(a=>a.lat!=null && a.lon!=null).map(a =>
      row((a.flight?.trim() || a.hex)+'   '+(typeof a.alt_baro==='number' ? a.alt_baro+' ft' : a.alt_baro || '—'),null,[a.lon,a.lat],a.alt_baro)));
  const cities = [['Aspen',39.19,-106.82],['London',51.51,-0.13],['Tokyo',35.68,139.69],['Cairo',30.04,31.24],['Sydney',-33.87,151.21]];
  const seas = [['English Channel',50,-2],['Gulf of Mexico',25,-90],['North Atlantic',40,-40],['Arabian Sea',15,65],['North Pacific',35,-145]];
  function locations(points) {
    return '?latitude='+points.map(p=>p[1])+'&longitude='+points.map(p=>p[2]);
  }
  feed('Ocean waves', '#7cdabb', 'Open-Meteo • marine', 'https://open-meteo.com/en/docs/marine-weather-api',
    'https://marine-api.open-meteo.com/v1/marine'+locations(seas)+'&current=wave_height', 30,
    d => d.map((a,i) => a.current.wave_height==null ? null : row(seas[i][0]+'    '+a.current.wave_height+' m',null,[a.longitude,a.latitude],a.current.wave_height)).filter(Boolean));
  feed('World weather', '#dbe9a1', 'Open-Meteo • current', 'https://open-meteo.com/',
    'https://api.open-meteo.com/v1/forecast'+locations(cities)+'&current=temperature_2m,wind_speed_10m&temperature_unit=fahrenheit&wind_speed_unit=mph', 15,
    d => d.map((a,i) => row(cities[i][0]+'   '+a.current.temperature_2m+' °F   '+a.current.wind_speed_10m+' mph',null,[a.longitude,a.latitude])));
  feed('ISS position', '#f4f3cb', 'Where the ISS at?', 'https://wheretheiss.at/',
    'https://api.wheretheiss.at/v1/satellites/25544', 0.5,
    a => [row('ISS    '+a.latitude.toFixed(2)+'°, '+a.longitude.toFixed(2)+'°',null,[a.longitude,a.latitude]),
      row('Altitude    '+Math.round(a.altitude)+' km'),row('Velocity    '+Math.round(a.velocity)+' km/h'),row(clock(a.timestamp*1000))]);
  feed('Space weather', gold, 'NOAA SWPC • planetary Kp', 'https://www.swpc.noaa.gov/products/planetary-k-index',
    'https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json', 15,
    d => d.slice(1).reverse().slice(0,12).map(a=>row('Kp '+a[1]+'    '+a[0].slice(0,16)+' UTC',null,null,Number(a[1]),dateOf(a[0]+" UTC"))));

  let current = map, main, timer, active = false, layer = null, focus = null;
  const screens = new Map();
  // North-polar azimuthal equidistant projection. The southern pole spans
  // the rim, so subdivide even the closing edge of the Antarctic polygon.
  const extras=new Map();
  let overhead;
  // Build the cartographic base once per selection / solar minute.
  const countries=window.NexusCountries || [];
  const D=Math.PI/180, lime='#cdff36', blue='#69d8ff', ink='#061021';
  const wrap=x=>((x+180)%360+360)%360-180;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
  const earth=make(2160,1080), pen=earth.getContext('2d',{willReadFrequently:true});
  const aliases={USA:['United States','US','U.S.','America'],GBR:['UK','Britain','U.K.'],ARE:['UAE'],RUS:['Russia'],TUR:['Turkey'],KOR:['South Korea'],PRK:['North Korea']};
  for(const c of countries) {
    c.path=new Path2D();
    for(const ring of c.rings) {
      for(let i=0;i<ring.length;i+=2) c.path[i?'lineTo':'moveTo'](1080+ring[i]*.6,540-ring[i+1]*.6);
      c.path.closePath();
    }
    c.match=new RegExp('\\b('+[c.name,c.code,...(aliases[c.code]||[])].filter(x=>x!==c.code || x==='USA').map(s=>s.replaceAll('.','\\.')).join('|')+')\\b','i');
  }
  let region=null,globe=false,lon=0,lat=0,zoom=1,hour=-1,baseKey='',pixels,ballKey='',spin=null;
  let viewPins=[],haloFrame=0;
  const ball=make(600,600), bc=ball.getContext('2d');
  const palette=['#caff39','#63bdff','#ff856f','#ffd756','#c195ff','#ffaf35','#ff657d','#70f7dd','#38d6ff','#bee866','#e7eeff','#efa45b'];
  channels.forEach((ch,i)=>{ch.glow=palette[i];ch.all=[];ch.original={url:ch.url,parse:ch.parse,label:ch.label,source:ch.source,home:ch.home};});
  const scope=()=>region?.name || 'Global overview';
  const within=(c,p)=>!!c && !!p && pen.isPointInPath(c.path,1080+p[0]*6,540-p[1]*6,'evenodd');
  // Offline mode: the last good copy of every global feed is kept on the phone (WF_STORE) and shown, marked CACHED/STALE with its date,
  // whenever the network is down or feeds are switched off. 'Feeds off' (dialog bar), window.WF_OFFLINE=true or ?feeds=off stop every request.
  const S=window.WF_STORE, CACHE_KEY='wf-nexus-cache-v1', OFF_KEY='wf-nexus-offline', regional=[1,2,3,7,9];
  let feedsOff=!!S?.get(OFF_KEY,false) || window.WF_OFFLINE===true || /[?&]feeds=off\b/.test(location.search);
  const online=()=>!feedsOff && navigator.onLine!==false;
  const stamp=t=>Date.now()-t>12*3600000?new Date(t).toISOString().slice(5,16).replace('T',' '):clock(t);
  function remember(ch) {
    const i=channels.indexOf(ch);
    if(!S || i<1 || (region && regional.includes(i)) || Date.now()-(ch.kept||0)<300000) return;
    ch.kept=Date.now();
    S.update(CACHE_KEY,o=>{
      o=o&&typeof o==='object'?o:{};
      o[i]={time:ch.time,rows:ch.all.slice(0,40).map(({title,link,point,metric,at})=>({title,link,point,metric,at}))};
      return o;
    },{});
  }
  {
    const kept=S?.get(CACHE_KEY,{})||{};
    channels.forEach((ch,i)=>{
      const k=i&&kept[i];
      if(!k || !Array.isArray(k.rows) || !k.rows.length || !Number.isFinite(k.time)) return;
      ch.all=annotate(ch,k.rows.filter(r=>r && typeof r.title==='string'));
      ch.time=k.time;ch.state='Cached';filterRows(ch);
    });
  }
  function base() {
    const now=new Date(), key=(region?.code||'')+Math.floor(+now/60000);
    if(key===baseKey) return;
    baseKey=key; pixels=null;
    pen.fillStyle='#0a2136';pen.fillRect(0,0,2160,1080);
    if(!countries.length){pen.save();pen.scale(1.5,1.5);pen.fillStyle='#355e67';pen.fill(coast);pen.restore();}
    for(const c of countries) {
      pen.fillStyle=c===region?'#759f46':'#315763';pen.fill(c.path,'evenodd');
      pen.strokeStyle='#5e8493';pen.lineWidth=.95;pen.stroke(c.path);
    }
    pen.fillStyle='rgba(153,202,232,.14)';
    for(let i=0;i<2160;i+=90)pen.fillRect(i,0,1,1080);
    for(let i=0;i<1080;i+=90)pen.fillRect(0,i,2160,1);
    // Approximate solar declination and equation of time in UTC.
    const day=(+now-Date.UTC(now.getUTCFullYear(),0,1))/86400000;
    const b=2*Math.PI*(day-80)/365.24;
    const dec=23.44*D*Math.sin(b), eq=9.87*Math.sin(2*b)-7.53*Math.cos(b)-1.5*Math.sin(b);
    const noon=180-(now.getUTCHours()*60+now.getUTCMinutes()+eq)/4;
    for(let x=0;x<2160;x+=3){
      const a=Math.cos((x/6-180-noon)*D)*Math.cos(dec);
      const y=540+6*Math.atan(a/(Math.sin(dec)||1e-8))/D;
      pen.fillStyle='rgba(0,4,25,.51)';pen.fillRect(x,dec>=0?y:0,3,dec>=0?1080-y:y);
    }
    if(region){pen.strokeStyle=lime;pen.lineWidth=1;pen.stroke(region.path);}
  }
  let globeImage;
  function sphere() {
    const key=[baseKey,lon,lat].join('/');
    if(ballKey===key)return;
    ballKey=key;
    if(!pixels)pixels=new Uint32Array(pen.getImageData(0,0,2160,1080).data.buffer);
    const img=globeImage||(globeImage=bc.createImageData(600,600)),out=new Uint32Array(img.data.buffer);
    const sin=Math.sin(lat*D),cos=Math.cos(lat*D);
    for(let y=0;y<600;y++) {
      const v=(299.5-y)/300, left=Math.sqrt(1-v*v);
      for(let x=Math.ceil(299.5-left*300);x<=299.5+left*300;x++) {
        const u=(x-299.5)/300,z=Math.sqrt(Math.max(0,1-v*v-u*u));
        const i=Math.floor(1080+6*wrap(lon+Math.atan2(u,z*cos-v*sin)/D));
        const j=clamp(Math.floor(540-6*Math.asin(clamp(v*cos+z*sin,-1,1))/D),0,1079);
        out[y*600+x]=pixels[j*2160+i];
      }
    }
    bc.putImageData(img,0,0);
  }
  const radius=()=>338*zoom;
  function xy([a,b]) {
    if(!globe)return [720+4*wrap(a-lon)*zoom,360+4*(lat-b)*zoom];
    const t=(a-lon)*D,p=b*D,q=lat*D,k=Math.cos(p)*Math.cos(t);
    if(Math.sin(p)*Math.sin(q)+k*Math.cos(q)<0)return null;
    return [720+radius()*Math.cos(p)*Math.sin(t),360-radius()*(Math.sin(p)*Math.cos(q)-k*Math.sin(q))];
  }
  function inverse(x,y) {
    if(!globe)return [wrap(lon+(x-720)/(4*zoom)),lat+(360-y)/(4*zoom)];
    const u=(x-720)/radius(),v=(360-y)/radius(),z=Math.sqrt(1-u*u-v*v);
    if(!Number.isFinite(z))return null;
    return [wrap(lon+Math.atan2(u,z*Math.cos(lat*D)-v*Math.sin(lat*D))/D),Math.asin(clamp(v*Math.cos(lat*D)+z*Math.sin(lat*D),-1,1))/D];
  }
  function dot(ctx,x,y,r,color) {
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
  }
  function world(ctx,phase=0) {
    if(!globe)lat=clamp(lat,-90+90/zoom,90-90/zoom);
    base();
    ctx.save();ctx.beginPath();ctx.rect(0,0,1440,720);ctx.clip();
    ctx.fillStyle='#040d19';ctx.fillRect(0,0,1440,720);
    if(globe) {
      sphere();
      const r=radius();
      ctx.shadowBlur=23;ctx.shadowColor='#3586bb';
      ctx.drawImage(ball,720-r,360-r,2*r,2*r);ctx.shadowBlur=0;
      const shade=ctx.createRadialGradient(720,360,r*.65,720,360,r);
      shade.addColorStop(0,'rgba(0,0,0,0)');shade.addColorStop(.95,'rgba(0,3,20,.27)');shade.addColorStop(1,'rgba(95,204,255,.45)');
      dot(ctx,720,360,r,shade);
    } else for(const k of [-1,0,1])ctx.drawImage(earth,720+(-720-4*lon+1440*k)*zoom,360+(-360+4*lat)*zoom,1440*zoom,720*zoom);
    if(!globe && zoom>1.4){
      ctx.save();
      ctx.translate(720-4*lon*zoom,360+4*lat*zoom);
      ctx.scale(zoom/1.5,zoom/1.5);ctx.translate(-1080,-540);
      ctx.lineWidth=1.8/zoom;ctx.strokeStyle='#577579';
      for(const c of countries)ctx.stroke(c.path);
      if(region){ctx.strokeStyle=lime;ctx.lineWidth=4/zoom;ctx.stroke(region.path);}
      ctx.restore();
    }
    const pins=[];
    for(const {ch,r} of points()) {
      const p=xy(r.point);if(p)pins.push({ch,r,p});
    }
    let arcs=0;
    for(const ch of channels.slice(1,3)) {
      if(layer && layer!==ch)continue;
      for(const r of ch.rows) {
        const refs=r.refs||[];
        for(const c of refs) {
          const p=xy([c.lon,c.lat]);if(p)pins.push({ch,r,p});
        }
        if(refs.length<2 || arcs>=15)continue;
        const a=xy([refs[0].lon,refs[0].lat]),b=xy([refs[1].lon,refs[1].lat]);
        if(!a||!b||(!globe&&Math.abs(a[0]-b[0])>720*zoom))continue;
        const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2-Math.min(150,Math.hypot(a[0]-b[0],a[1]-b[1])*.34);
        ctx.strokeStyle=ch.glow;ctx.lineWidth=2;ctx.globalAlpha=.62;ctx.beginPath();ctx.moveTo(...a);ctx.quadraticCurveTo(mx,my,...b);ctx.stroke();ctx.globalAlpha=1;
        const t=(phase+arcs++*.21)%1,s=1-t;
        dot(ctx,s*s*a[0]+2*t*s*mx+t*t*b[0],s*s*a[1]+2*t*s*my+t*t*b[1],4,white);
      }
    }
    for(const {p,ch} of pins) {
      ctx.globalAlpha=.21;dot(ctx,...p,13,ch.glow);ctx.globalAlpha=1;
      dot(ctx,...p,5,ch.glow);dot(ctx,...p,2,white);
    }
    if(region) {
      const p=xy([region.lon,region.lat]);
      if(p){ctx.font='bold 25px monospace';
        const label=region.name.toUpperCase(),width=ctx.measureText(label).width;
        ctx.fillStyle='#051224';ctx.fillRect(p[0]-width/2-9,p[1]-53,width+18,35);
        ctx.fillStyle=lime;ctx.fillText(label,p[0]-width/2,p[1]-27);}
    }
    ctx.restore();
    return {pins,arcs};
  }
  const startHour=()=>Math.floor(Date.now()/3600000)*3600000-23*3600000;
  function histogram(ctx,w,h) {
    const counts=Array(24).fill(0);
    for(const ch of channels.slice(1))if(!layer||ch===layer)for(const r of ch.scoped||[]){
      const n=Math.floor((r.at-startHour())/3600000);
      if(n>=0&&n<24)counts[n]++;
    }
    ctx.fillStyle='#071325';ctx.fillRect(0,0,w,h);
    const max=Math.max(...counts,1);
    counts.forEach((n,i)=>{
      const x=i*w/24,height=n/max*(h-31);
      ctx.fillStyle=i===hour?lime:n?blue:'#34455d';ctx.fillRect(x+2,h-height-24,w/24-4,height+3);
      ctx.font='bold 16px monospace';ctx.fillText(clock(startHour()+3600000*i).slice(0,2),x+3,h-3);
    });
  }
  const dateOf=s=>Date.parse(String(s||'').replace(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z$/,'$1-$2-$3T$4:$5:$6Z'));
  function annotate(ch,rows) {
    if(ch===channels[1]||ch===channels[2])for(const r of rows) {
      r.refs=countries.filter(c=>c.match.test(r.title));
      if(region && r.refs.includes(region))r.refs=[region,...r.refs.filter(c=>c!==region)];
    }
    return rows;
  }
  function filterRows(ch) {
    let rows=ch.all;
    const local=region && (ch===channels[5]||ch===channels[6]);
    if(local)rows=rows.filter(r=>within(region,r.point));
    ch.scoped=rows;
    ch.rows=hour<0?rows:rows.filter(r=>Math.floor((r.at-startHour())/3600000)===hour);
  }
  function sync() {
    channels.forEach((ch,i)=>{picker.children?.[i] && (picker.children[i].textContent=ch.label);});
    for(const ch of channels.slice(1)){
      filterRows(ch);draw(screens.get(ch),ch);
      if(extras.has(ch))drawEntry(ch,extras.get(ch));
    }
    refresh();
  }
  function country(c) {
    region=c;focus=null;layer=null;hour=-1;
    lon=c?.lon||0;lat=c?.lat||0;
    if(c) {
      const biggest=c.rings.reduce((a,b)=>a.length>b.length?a:b);
      let span=1;
      for(let i=0;i<biggest.length;i+=2)span=Math.max(span,Math.abs(wrap(biggest[i]/10-lon)),2*Math.abs(biggest[i+1]/10-lat));
      zoom=clamp((globe?74:133)/span,1,10);
    } else zoom=1;
    if(!globe)lat=clamp(lat,-90+90/zoom,90-90/zoom);
    pickerCountry.value=c?.code||'';
    for(const i of [1,2,3,7,9]) {
      const ch=channels[i];
      if(!ch.saved)ch.saved={all:ch.all,time:ch.time,state:ch.state};
      ch.pending?.abort();ch.pending=null;
      Object.assign(ch,ch.original,{state:'Connecting',time:0,all:[],due:0});
      if(!c){Object.assign(ch,ch.saved);delete ch.saved;ch.due=(ch.time||0)+ch.interval;continue;}
      const q=c.code==='USA'?'United States':c.name;
      if(i<=2) {
        const terms='"'+q+'" '+(i===2?'(airstrike OR fighting OR ceasefire OR conflict) ':'')+'sourcelang:english';
        ch.url='https://api.gdeltproject.org/api/v2/doc/doc?query='+encodeURIComponent(terms)+'&mode=artlist&format=json&sort=datedesc&timespan=24h&maxrecords=45';
        ch.source='GDELT · '+c.code;ch.home='https://www.gdeltproject.org/';
        ch.parse=channels[2].original.parse;
        ch.all=ch.saved.all.filter(r=>r.refs?.includes(c));
        if(ch.all.length){ch.state='Cached';ch.time=ch.saved.time;}
      } else if(i===3) {
        ch.label='Economy · '+c.code;
        ch.home='https://data.worldbank.org/indicator/NY.GDP.MKTP.CD';
        ch.source='Natural Earth · dated estimates';
        ch.all=[row(c.name+'   '+c.region),...(c.pop>0?[row('Population   '+c.pop.toLocaleString('en-US')+'   / '+c.year)]:[])];
        if(c.gdp>0 && c.gy>0)ch.all.push(row('GDP   $'+(c.gdp/1000).toFixed(2)+'B   / '+c.gy));
        ch.state='Baseline';ch.time=Date.now();
        ch.url='https://api.worldbank.org/v2/country/'+c.code+'/indicator/NY.GDP.MKTP.CD?format=json&mrnev=1';
        ch.parse=d=>{
          const g=d[1]?.[0];if(!g?.value)throw Error('No GDP');
          ch.source='World Bank GDP · Natural Earth';
          return [ch.all[0],row('GDP   $'+(g.value/1e9).toFixed(2)+'B   / '+g.date),...ch.all.filter(r=>r.title.startsWith('Population'))];
        };
      } else if(i===7) {
        ch.url='https://api.airplanes.live/v2/point/'+c.lat+'/'+c.lon+'/50';
        ch.source='Airplanes.live · '+c.code+' center 50 NM';
      } else {
        ch.label='Weather · '+c.code;
        ch.source='Open-Meteo · map center';
        ch.url='https://api.open-meteo.com/v1/forecast?latitude='+c.lat+'&longitude='+c.lon+'&current=temperature_2m,wind_speed_10m,relative_humidity_2m&temperature_unit=fahrenheit&wind_speed_unit=mph';
        ch.parse=d=>[row(c.name+'    '+d.current.temperature_2m+' °F',null,[d.longitude,d.latitude]),row('Wind    '+d.current.wind_speed_10m+' mph'),row('Humidity    '+d.current.relative_humidity_2m+'%')];
      }
    }
    sync();poll();
  }
  function panel(w,h) {
    const c=document.createElement('canvas');
    c.width=w; c.height=h;
    const texture=new THREE.CanvasTexture(c);
    texture.colorSpace=THREE.SRGBColorSpace;
    return {c,texture};
  }
  function project(lon,lat) {
    const a=lon*Math.PI/180, r=694*(90-lat)/180;
    return [768+r*Math.sin(a),768+r*Math.cos(a)];
  }
  function ceiling() {
    overhead=panel(1536,1536);
    const base=document.createElement('canvas');
    base.width=base.height=1536;
    const ctx=base.getContext('2d'), path=new Path2D();
    for(const polygon of coastline.split('Z')) {
      if(!polygon) continue;
      const v=polygon.slice(1).split(' ').map(Number);
      path.moveTo(...project(v[0]/4-180,90-v[1]/4));
      for(let i=2;i<v.length;i+=2) {
        const dx=v[i]-v[i-2], dy=v[i+1]-v[i-1];
        const steps=Math.max(1,Math.ceil(Math.abs(dx)/8));
        for(let j=1;j<=steps;j++)
          path.lineTo(...project((v[i-2]+dx*j/steps)/4-180,90-(v[i-1]+dy*j/steps)/4));
      }
      path.closePath();
    }
    function ring(r,color,width) {
      ctx.beginPath();ctx.arc(768,768,r,0,2*Math.PI);
      ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
    }
    ctx.fillStyle='#010503';ctx.fillRect(0,0,1536,1536);
    ctx.fillStyle='#365a38';ctx.fill(path,'evenodd');
    ctx.lineWidth=1.6;ctx.strokeStyle='#9ac28b';ctx.stroke(path);
    for(let k=1;k<=6;k++) ring(k*694/6,k===3?'#bdce87':'#709b6e',k===3?2:1);
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 21px monospace';
    for(let lon=-180;lon<180;lon+=2) {
      ctx.save();ctx.translate(768,768);ctx.rotate(-lon*Math.PI/180);
      const major=lon%30===0;
      ctx.fillStyle=major?'#d7faae':'#758568';
      ctx.fillRect(-1,699,2,major?17:lon%10===0?11:6);
      if(major) {
        ctx.fillStyle='rgba(185,228,163,.4)';ctx.fillRect(-.75,0,1.5,694);
        ctx.fillStyle='#d7faae';
        ctx.fillText(Math.abs(lon)+'°'+(lon===0||lon===-180?'':lon>0?'E':'W'),0,737);
      }
      ctx.restore();
    }
    ring(756,'#a5d47c',3);ring(763,'#45603a',2);ring(10,'#ebffcb',3);
    overhead.base=base;
    plotCeiling();
    return overhead.texture;
  }
  function plotCeiling() {
    if(!overhead) return;
    const ctx=overhead.c.getContext('2d');
    ctx.drawImage(overhead.base,0,0);
    for(const {ch,r} of points()) {
      const [x,y]=project(...r.point);
      ctx.fillStyle=ch.glow;ctx.strokeStyle='#020804';ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(x,y,6,0,Math.PI*2);ctx.fill();ctx.stroke();
    }
    for(const ch of channels.slice(1,3))if(!layer||layer===ch)
      for(const r of ch.rows)for(const c of r.refs||[])dot(ctx,...project(c.lon,c.lat),6,ch.glow);
    if(region) {
      const [x,y]=project(region.lon,region.lat);
      ctx.strokeStyle=lime;ctx.lineWidth=4;ctx.beginPath();ctx.arc(x,y,19,0,2*Math.PI);ctx.stroke();
      ctx.font='bold 21px monospace';ctx.fillStyle=lime;ctx.fillText(region.code,x-18,y-27);
    }
    overhead.texture.needsUpdate=true;
  }
  function entrance(i) {
    const ch=channels[i];
    if(i===1) return screens.get(ch).texture;
    const p=panel(384,896);
    extras.set(ch,p); drawEntry(ch,p);
    return p.texture;
  }
  function drawEntry(ch,p) {
    const ctx=p.c.getContext('2d');
    ctx.fillStyle='#071426';ctx.fillRect(0,0,384,896);
    ctx.fillStyle=ch.glow;ctx.fillRect(0,0,384,9);
    function label(t,y,size,color) {
      ctx.font='bold '+size+'px monospace';ctx.fillStyle=color;
      ctx.fillText(t,20,y,344);
    }
    label(ch===channels[5]?'SEISMIC':'WEATHER',72,52,ch.glow);
    label(ch.source,115,22,white);
    atlas(ctx,12,143,360,180,ch);
    ch.rows.slice(0,5).forEach(({title},i)=>{
      const y=385+i*96;
      const [primary,...rest]=title.split(/\s{2,}/);
      label(primary,y,34,ch.glow);
      label(rest.join('  ').split(' · ')[0].slice(0,33),y+34,24,white);
      ctx.fillStyle='#263c51';ctx.fillRect(20,y+48,344,2);
    });
    label((region?.code||'WORLD')+' / '+(ch.state==='Ready'?clock(ch.time):ch.state.toUpperCase()),868,25,ch.glow);
    p.texture.needsUpdate=true;
  }
  function card(ch,big) {
    const c = document.createElement('canvas');
    c.width = big ? 1440 : 768;
    c.height = big ? 864 : 352;
    const texture = new THREE.CanvasTexture(c);
    texture.colorSpace = THREE.SRGBColorSpace;
    const panel = {c,texture,big};
    if (big) main = panel;
    else screens.set(ch,panel);
    draw(panel,ch);
    return texture;
  }
  function points(filter=layer) {
    return channels.filter(ch=>!filter || filter===ch).flatMap(ch=>
      ch.rows.filter(r=>r.point && Number.isFinite(r.point[0]) && Number.isFinite(r.point[1])).map(r=>({ch,r})));
  }
  function atlas(ctx,x,y,w,h,filter=layer) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(w/1440,h/720);
    ctx.fillStyle='#23435b';
    ctx.strokeStyle='#6fabb7';
    ctx.lineWidth=1.4;
    ctx.fill(coast,'evenodd');
    ctx.stroke(coast);
    ctx.fillStyle='rgba(184,235,150,.18)';
    for(let i=0;i<1440;i+=120) ctx.fillRect(i,0,2,720);
    for(let i=0;i<720;i+=120) ctx.fillRect(0,i,1440,2);
    for(const {ch,r} of points(filter)) {
      const [lon,lat]=r.point;
      ctx.fillStyle=ch.glow;
      ctx.globalAlpha=0.22;
      ctx.beginPath(); ctx.arc(720+4*lon,360-4*lat,15,0,7); ctx.fill();
      ctx.globalAlpha=1;
      ctx.beginPath(); ctx.arc(720+4*lon,360-4*lat,6,0,7); ctx.fill();
    }
    ctx.restore();
  }
  function draw({c,texture,big},ch) {
    const ctx=c.getContext('2d'), w=c.width, h=c.height;
    const ix=channels.indexOf(ch), accent=ch.glow, muted='#a7c1da';
    const pad=big?32:20, index=n=>String(n).padStart(2,'0');
    function rect(x,y,a,b,color) {
      ctx.fillStyle=color; ctx.fillRect(x,y,a,b);
    }
    function print(s,x,y,size,color,max=w-x-pad,mono=false) {
      ctx.font='bold '+size+'px '+(mono?'ui-monospace, monospace':'"Arial Narrow", "Helvetica Neue", Arial, sans-serif');
      ctx.fillStyle=color;
      let t=String(s).slice(0,230);
      if(ctx.measureText(t).width>max) {
        while(t && ctx.measureText(t+'…').width>max) t=t.slice(0,-1);
        t+='…';
      }
      ctx.fillText(t,x,y);
    }
    rect(0,0,w,h,'#030b17');
    rect(0,0,w,7,accent);
    rect(0,7,w,big?92:60,'#0c1c30');
    const badge=big?72:46;
    rect(pad,big?21:14,badge,big?61:44,accent);
    print(index(ix+1),pad+(big?10:5),big?66:47,big?42:29,'#071006',badge,true);
    print(((region ? ([4,8,10,11].includes(ix)?'GLOBAL':region.code)+' / ':'')+ch.label).toUpperCase(),pad+badge+14,big?69:48,big?52:33,white,big?893:470);
    const state=ch===map ? points().length+(points().length===1?' PLOT':' PLOTS') : ch.state==='Ready'?ch.rows.length+(ch.rows.length===1?' ITEM':' ITEMS'):ch.state.toUpperCase();
    print(state,big?1116:585,big?62:45,big?31:21,['Offline','Cached','Stale'].includes(ch.state)?gold:accent,260,true);
    if(ch===map) {
      if(big) {
        rect(0,0,w,h,ink);
        rect(0,0,12,91,lime);
        print(scope().toUpperCase(),34,62,47,white,870);
        print((globe?'GLOBE':'ATLAS')+'   /   '+clock(Date.now()),993,60,29,lime,430,true);
        [1,2,5,6,7,8,9,10].forEach((n,i)=>{
          const item=channels[n], x=22+i*176;
          rect(x,96,168,5,item.glow);
          print(['WIRE','CONFLICT','QUAKES','HAZARDS','FLIGHTS','MARINE','WEATHER','ORBIT'][i],x,134,23,item.glow,165,true);
        });
        ctx.save();ctx.translate(16,154);ctx.scale(.735,.735);world(ctx);ctx.restore();
        print('INTEL   /   '+(region?.code||'WORLD'),1092,185,28,lime,332,true);
        channels.slice(1,7).forEach((item,i)=>{
          const y=224+i*76;
          print(item.label.toUpperCase(),1092,y,21,item.glow,320,true);
          print(item.rows[0]?.title||item.state,1092,y+31,23,white,320);
          rect(1092,y+46,310,1,'#385167');
        });
        print(hour<0?'EVENTS   /   LAST 24H   /   UTC':'UTC   /   '+clock(startHour()+hour*3600000),28,719,23,blue,680,true);
        print('TAP TO EXPLORE',1110,719,23,lime,300,true);
        ctx.save();ctx.translate(24,735);histogram(ctx,1392,68);ctx.restore();
        const wire=channels[1];
        print(wire.rows[0]?.title||'Select a country to inspect regional activity',26,846,30,white,1380);
      } else {
        ctx.save();ctx.translate(105,70);ctx.scale(.385,.385);world(ctx);ctx.restore();
      }
    } else {
      const geo=ch.rows.some(r=>r.point);
      const cols=geo?(big?678:351):w-2*pad;
      if(geo) {
        const mw=big?659:337, mx=w-pad-mw, my=big?166:105;
        rect(mx,my,mw,mw/2,'#071729');
        atlas(ctx,mx,my,mw,mw/2,ch);
        print('GEOLOCATED   /   '+ch.rows.filter(r=>r.point).length,mx,my+mw/2+(big?42:27),big?24:17,accent,mw,true);
        const [lon,lat]=ch.rows.find(r=>r.point).point;
        if(big) print('01   '+lat.toFixed(3)+'°   '+lon.toFixed(3)+'°',mx,602,30,white,mw,true);
      }
      const bars=ch.rows.map(r=>r.metric).filter(Number.isFinite);
      const peak=Math.max(1,...bars.map(Math.abs));
      const rows=ch.rows.length?ch.rows:[row(ch.state==='Connecting'?'Connecting to source…':ch.state==='Ready'?'No current reports':feedsOff?'Feeds off · offline mode':navigator.onLine===false?'No network · waiting for a connection':'Feed unavailable · automatic retry')];
      const limit=big?7:4;
      rows.slice(0,limit).forEach((r,i)=>{
        const y=(big?176:114)+i*(big?88:57);
        print(index(i+1),pad,y,big?25:18,accent,52,true);
        print(r.title,pad+(big?60:34),y,big?36:24,i===0?white:'#c1d7ed',cols-(big?70:38));
        rect(pad,y+(big?23:14),cols,2,'#263c51');
        if(Number.isFinite(r.metric)) rect(pad,y+(big?22:13),cols*Math.abs(r.metric)/peak,big?6:4,accent);
      });
      const foot=big?775:314;
      rect(0,foot,w,h-foot,'#0c1c30');
      print(ch.source,pad,foot+(big?54:31),big?29:20,muted,big?916:480,true);
      print(ch.time?stamp(ch.time):'NO SIGNAL',big?1160:590,foot+(big?54:31),big?29:19,accent,260,true);
    }
    texture.needsUpdate=true;
  }
  // Keep the controls in a native modal so the ship behind it is inert.
  function node(tag,parent,text,css='') {
    const el=document.createElement(tag);
    if(text!=null) el.textContent=text;
    el.style.cssText=css;
    parent.append(el);
    return el;
  }
  const dialog=node('dialog',document.body,null,'margin:auto;width:98vw;max-width:1620px;height:96dvh;max-height:96vh;padding:0;background:#040b16;color:'+white+';border:1px solid #354d66;border-radius:16px;font:16px/1.4 system-ui;touch-action:pan-y;overflow:auto;overscroll-behavior:contain');
  dialog.setAttribute('aria-label','Media Nexus');
  const bar=node('div',dialog,null,'position:sticky;top:0;display:flex;gap:8px;padding:10px;background:#0c1c30;z-index:1');
  const control='border:1px solid #354d66;border-radius:8px;color:'+cyan+';background:#0e2135;min-height:44px;font:600 15px system-ui;padding:8px;cursor:pointer';
  const picker=node('select',bar,null,control+';min-width:0;flex:1');
  channels.forEach(ch=>node('option',picker,ch.label));
  picker.onchange=()=>tune(picker.selectedIndex);
  const home=node('button',bar,'Map',control);
  home.onclick=()=>tune(0);
  const live=node('button',bar,'',control);
  const liveLabel=()=>{live.textContent=feedsOff?'Feeds off':'Feeds live';live.style.color=feedsOff?gold:cyan;};
  liveLabel();
  live.onclick=()=>{
    feedsOff=!feedsOff;S?.set(OFF_KEY,feedsOff);liveLabel();
    if(!feedsOff)channels.forEach(ch=>{ch.due=0;});
    poll();refresh();
  };
  node('button',bar,'Close',control).onclick=()=>dialog.close();
  const body=node('div',dialog,null,'padding:12px 16px 32px');
  const board=node('div',body,null,'font-family:"Arial Narrow",system-ui,sans-serif');
  const tools=node('div',board,null,'display:flex;flex-wrap:wrap;gap:5px;margin:0 0 8px');
  const small=control+';background:#0e2136;border:1px solid #34516a;border-radius:3px;color:#cce9ff;min-height:38px;font:bold 14px monospace';
  const pickerCountry=node('select',tools,null,small+';min-width:132px;flex:1;width:155px');
  pickerCountry.setAttribute('aria-label','Select country');
  node('option',pickerCountry,'Global overview').value='';
  countries.forEach(c=>node('option',pickerCountry,c.name).value=c.code);
  pickerCountry.onchange=()=>country(countries.find(c=>c.code===pickerCountry.value)||null);
  const button=(parent,label,fn)=>{const b=node('button',parent,label,small);b.onclick=fn;return b;};
  const mode=button(tools,'Globe',()=>{
    if(canvas.animate)canvas.animate([{opacity:.28,transform:'scale(.95)'},{opacity:1,transform:'scale(1)'}],{duration:310});
    globe=!globe;mode.textContent=globe?'Flat map':'Globe';
    zoom=zoom===1?1:clamp(zoom*(globe ? .63 : 1.59),1,12);refresh();
  });
  function scale(k){zoom=clamp(zoom*k,1,12);refresh();}
  button(tools,'−',()=>scale(.67));button(tools,'+',()=>scale(1.5));
  button(tools,'Reset',()=>country(null));
  const layers=[null,...channels.slice(1,3),...channels.slice(5,11)];
  const strip=node('div',board,null,'display:flex;gap:5px;overflow-x:auto;touch-action:pan-x;padding-bottom:6px');
  const tabs=layers.map((item,i)=>{
    const b=button(strip,['ALL','WIRE','CONFLICT','QUAKES','HAZARDS','AIR','SEA','WEATHER','ISS'][i],()=>{
      layer=item;focus=null;refresh();
    });
    b.style.borderTop='3px solid '+(item?.glow||lime);return b;
  });
  const grid=node('div',board);
  grid.className='nx-grid';
  const style=node('style',dialog,`
    .nx-grid{display:grid;grid-template-columns:minmax(0,1fr);gap:10px}
    .nx-feed{max-height:210px;overflow:auto;overscroll-behavior:contain;background:#071528}
    @media(min-width:960px){.nx-grid{grid-template-columns:19% minmax(0,1fr) 19%}.nx-feed{max-height:385px}.nx-grid .nx-left{grid-area:1 / 1}.nx-grid .nx-center{grid-area:1 / 2}}
    .nx-feed button:hover,.nx-feed button:focus{background:#143854!important}
  `);
  const center=node('div',grid,null,'min-width:0');center.className='nx-center';
  const canvas=node('canvas',center,null,'display:block;width:100%;touch-action:none;cursor:grab;background:#040d19');
  canvas.width=1440;canvas.height=720;
  const caption=node('div',center,'','color:'+lime+';font:bold 13px monospace;margin:7px 0');
  const hist=node('canvas',center,null,'display:block;width:100%;cursor:pointer');
  hist.width=960;hist.height=82;
  const period=node('div',center,null,'display:flex;align-items:center;gap:8px');
  const slider=node('input',period,null,'flex:1;min-width:64px;accent-color:'+lime);
  slider.type='range';slider.min=0;slider.max=23;
  slider.setAttribute('aria-label','UTC hour in the last 24 hours');
  function setHour(i){hour=i;focus=null;sync();}
  slider.oninput=()=>setHour(Number(slider.value));
  hist.onclick=e=>{const b=hist.getBoundingClientRect();setHour(clamp(Math.floor(24*(e.clientX-b.left)/b.width),0,23));};
  button(period,'All times',()=>setHour(-1));
  const left=node('div',grid), right=node('div',grid);
  left.className='nx-feed nx-left';right.className='nx-feed';
  dialog.addEventListener('close',()=>{clearTimeout(haloFrame);spin=null;});
  function feedColumn(parent,title,items) {
    const top=parent.scrollTop;
    parent.replaceChildren();
    node('div',parent,title,'position:sticky;top:0;color:#071325;background:'+lime+';font:bold 14px monospace;padding:8px');
    for(const {ch,r} of items.slice(0,40)){
      const b=node('button',parent,null,'display:block;text-align:left;width:100%;background:none;border:0;border-bottom:1px solid #274057;padding:9px;color:white;font:14px/1.35 system-ui');
      node('div',b,ch.label.toUpperCase()+(r.at?' / '+clock(r.at):''),'font:bold 11px monospace;color:'+ch.glow+';margin-bottom:4px');
      node('span',b,r.title);
      b.onclick=()=>{
        focus=r;const c=r.refs?.[0];
        if(r.point||c){[lon,lat]=r.point||[c.lon,c.lat];zoom=Math.max(zoom,2);}
        refresh();list.scrollIntoView?.({block:'nearest'});
      };
    }
    if(!items.length)node('div',parent,'No matching reports','padding:12px;color:#adc1d3');
    parent.scrollTop=top;
  }
  function renderBoard() {
    const ctx=canvas.getContext('2d');
    const {pins,arcs}=world(ctx,(performance.now()%5000)/5000);
    viewPins=pins;
    clearTimeout(haloFrame);
    if(arcs && dialog.open && active && current===map && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
      haloFrame=setTimeout(renderBoard,85);
  }
  function dashboard() {
    renderBoard();
    tabs.forEach((b,i)=>{b.style.background=layer===layers[i]?'#325271':'#0a1726';b.style.color=layers[i]?.glow||lime;});
    histogram(hist.getContext('2d'),960,82);
    slider.value=hour<0?23:hour;
    caption.textContent=scope().toUpperCase()+'  /  '+(hour<0?'24H ACTIVITY • UTC':clock(startHour()+hour*3600000)+' – '+clock(startHour()+(hour+1)*3600000));
    const entries=arr=>arr.filter(ch=>!layer||ch===layer).flatMap(ch=>ch.rows.map(r=>({ch,r}))).sort((a,b)=>(b.r.at||0)-(a.r.at||0));
    feedColumn(left,region?'COUNTRY BRIEF':'WORLD WIRE',entries(channels.slice(1,4)));
    feedColumn(right,'EVENT FEED',entries(channels.slice(4)));
  }
  function locate(e) {
    const b=canvas.getBoundingClientRect();
    return [(e.clientX-b.left)*1440/b.width,(e.clientY-b.top)*720/b.height];
  }
  canvas.onpointerdown=e=>{
    if(!e.isPrimary)return;
    canvas.setPointerCapture?.(e.pointerId);
    spin={pos:locate(e),lon,lat,moved:false};
  };
  canvas.onpointermove=e=>{
    if(!spin||!e.isPrimary)return;
    const [x,y]=locate(e),dx=x-spin.pos[0],dy=y-spin.pos[1];
    if(!spin.moved&&Math.hypot(dx,dy)<10)return;
    spin.moved=true;
    const k=globe?1/(D*radius()):1/(4*zoom);
    lon=wrap(spin.lon-dx*k);lat=clamp(spin.lat+dy*k,-89,89);
    if(!spin.scheduled) {
      const gesture=spin;
      gesture.scheduled=true;
      requestAnimationFrame(()=>{gesture.scheduled=false;if(spin===gesture)renderBoard();});
    }
  };
  let skipClick=false;
  canvas.onpointerup=e=>{if(!e.isPrimary)return;skipClick=!!spin?.moved;spin=null;if(skipClick)refresh();};
  canvas.onpointercancel=()=>{spin=null;skipClick=false;};
  canvas.onclick=e=>{
    if(skipClick){skipClick=false;return;}
    const [x,y]=locate(e),ll=inverse(x,y);
    if(!ll)return;
    let best=Math.min(38,13*1440/canvas.getBoundingClientRect().width);
    focus=null;
    for(const {r,p} of viewPins){
      const d=Math.hypot(p[0]-x,p[1]-y);
      if(d<best){best=d;focus=r;}
    }
    if(focus){details();list.scrollIntoView?.({block:'nearest'});return;}
    const c=countries.find(c=>within(c,ll));
    if(c)country(c);
  };
  const status=node('div',body,'','margin:10px 0;color:'+gold);
  const links=node('div',body);
  const list=node('div',body);
  function link(parent,text,url) {
    if(!/^https:\/\//i.test(url||'')) return;
    const a=node('a',parent,text,'display:inline-block;color:'+cyan+';padding:10px 14px 10px 0');
    a.target='_blank'; a.rel='noopener noreferrer'; a.href=url;
  }
  function details() {
    if(!dialog.open) return;
    const isMap=current===map;
    board.style.display=isMap?'block':'none';
    links.replaceChildren(); list.replaceChildren();
    if(isMap) {
      dashboard();
      status.textContent='Drag to pan or rotate · Tap land to select a country · Dots open reports. Arcs connect countries named in the same headline. Shading shows current daylight. The timeline counts dated items in loaded feeds only.';
      if(!online())node('div',links,(feedsOff?'Feeds off':'No network')+' · showing feeds saved on this device','color:#ffc46c;font:13px monospace;margin:8px 0');
      const down=channels.slice(1).filter(ch=>ch.state==='Offline'||ch.state==='Stale'||ch.state==='Cached');
      if(down.length)node('div',links,'Offline, saved or stale · '+down.map(ch=>ch.label).join(' · '),'color:#ffc46c;font:13px monospace;margin:8px 0');
      link(links,'Natural Earth ↗','https://www.naturalearthdata.com/');
      link(links,'Vessel traffic ↗','https://www.marinetraffic.com/');
      if(focus) {
        const ch=channels.find(c=>c.rows.includes(focus));
        if(ch)showRow({r:focus,ch});
      }
    } else {
      status.textContent=current.source+' · '+summary(current);
      link(links,'Source ↗',current.home);
      if(current===channels[8]) link(links,'Vessel traffic ↗','https://www.marinetraffic.com/');
      current.rows.slice(0,100).forEach(r=>showRow({r,ch:current}));
    }
  }
  function summary(ch) {
    return (ch.state==='Ready'?ch.rows.length+' reports':ch.state)+(ch.time?' · fetched '+stamp(ch.time):'');
  }
  function showRow({r,ch}) {
    const d=node('div',list,null,'padding:12px 0;border-top:1px solid #283a23;overflow-wrap:anywhere');
    node('div',d,r.title);
    if(r.at)node('div',d,new Date(r.at).toISOString().slice(0,16).replace('T',' ')+' UTC');
    if(current===map){
      const choices=r.refs||countries.filter(c=>within(c,r.point));
      for(const c of choices)button(d,'Explore '+c.name,()=>country(c));
    }
    if(r.point) node('small',d,ch.label+' · '+r.point[1].toFixed(3)+', '+r.point[0].toFixed(3));
    node('br',d);
    link(d,'Read ↗',r.link);
    const save=node('button',d,'Save .md',control);
    save.onclick=()=>{
      const a=document.createElement('a');
      const note=['# '+r.title,'',ch.label+' · '+ch.source,new Date(ch.time).toISOString(),r.point?'Coordinates: '+r.point[1]+', '+r.point[0]:'',r.link || ch.home,'','#wayfarer/media'].join('\n');
      a.href=URL.createObjectURL(new Blob([note],{type:'text/markdown'}));
      a.download='Wayfarer-'+Date.now()+'.md'; a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    };
  }
  function refresh(ch) {
    if(ch) draw(screens.get(ch),ch);
    if(extras.has(ch)) drawEntry(ch,extras.get(ch));
    if(!ch || layers.includes(ch)) plotCeiling();
    if(!ch || layers.includes(ch)) draw(screens.get(map),map);
    if(!ch || current===ch || current===map) {
      draw(main,current);
      details();
    }
  }
  async function load(ch) {
    const controller=new AbortController();
    ch.pending=controller;
    const timeout=setTimeout(()=>controller.abort(),12000);
    try {
      const res=await fetch(ch.url,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});
      if(!res.ok) throw Error(res.status);
      const payload=await res.json();
      if(ch.pending!==controller)return;
      const rows=ch.parse(payload);
      if(ch.pending!==controller) return;
      ch.all=annotate(ch,rows.filter(r=>typeof r.title==='string' && r.title.length).slice(0,300));
      filterRows(ch);
      ch.state='Ready'; ch.time=Date.now();
      remember(ch);
    } catch {
      if(ch.pending!==controller) return;
      ch.state=ch===channels[3] && region && ch.all.length?'Baseline':ch.time?'Stale':'Offline';
    } finally {
      clearTimeout(timeout);
      if(ch.pending===controller) {
        ch.pending=null;
        ch.due=Date.now()+(ch.state==='Ready'?ch.interval:Math.max(120000,Math.min(ch.interval,600000)));
        refresh(ch);
      }
    }
  }
  function poll() {
    if(!active) return;
    const jobs=channels.slice(1);
    if(!online()) {
      let changed=false;
      for(const ch of jobs) {
        if(ch.pending){ch.pending.abort();ch.pending=null;}
        if(ch.state==='Connecting'||ch.state==='Ready'){ch.state=ch.all.length?'Cached':'Offline';changed=true;}
      }
      if(changed)refresh();
      return;
    }
    const slots=3-jobs.filter(ch=>ch.pending).length;
    jobs.filter(ch=>!ch.pending && ch.due<=Date.now()).slice(0,slots).forEach(load);
  }
  function stop() {
    clearTimeout(haloFrame);active=false;
    clearInterval(timer);
    channels.forEach(ch=>{ch.pending?.abort();ch.pending=null;});
  }
  function start() {
    if(!main || screens.size!==channels.length || active || document.hidden) return;
    active=true;poll();if(dialog.open)details();
    let last=Math.floor(Date.now()/60000);
    timer=setInterval(()=>{
      poll();
      const minute=Math.floor(Date.now()/60000);
      if(minute!==last){last=minute;if(hour>=0)sync();else if(current===map)refresh();}
    },1000);
  }
  document.addEventListener('visibilitychange',()=>document.hidden?stop():start());
  window.addEventListener('pagehide',stop);
  window.addEventListener('pageshow',start);
  window.addEventListener('online',()=>{channels.forEach(ch=>{ch.due=0;});poll();});
  window.addEventListener('offline',poll);
  return {channels,card,start,ceiling,entrance,
    select(i) {
      current=channels[i];picker.selectedIndex=i;focus=null;
      if(i===0)layer=null;
      dialog.scrollTop=0;
      refresh();
    },
    open() {
      if(dialog.open) return;
      if(document.pointerLockElement) document.exitPointerLock();
      dialog.showModal();details();
    },
    get opened(){return dialog.open;}
  };
};
