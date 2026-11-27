console.log("JS 연결 성공");

let weatherData = {};

let isLoading = false;


// =============================
// Lucide 아이콘 실행
// =============================

function updateIcons() {

    if (window.lucide) {
        lucide.createIcons();
    }

}


// =============================
// HTML 텍스트 변경
// =============================

function setText(id, value) {

    const element = document.getElementById(id);

    if (element) {
        element.textContent = value;
    }

}


// =============================
// 숫자 표시 함수
// =============================

function formatValue(value, digits = 1) {

    if (value == null || !Number.isFinite(Number(value))) {
        return "--";
    }

    return Number(value).toFixed(digits);

}


// =============================
// 로딩 상태 설정
// =============================

function setLoading(loading) {

    isLoading = loading;

    const refreshBtn =
        document.querySelector("#refreshBtn");

    refreshBtn.disabled = loading;

    refreshBtn.classList.toggle("loading", loading);

}


// =============================
// 현재 위치 가져오기
// =============================

function getLocation() {

    if (isLoading) {
        return;
    }

    setLoading(true);

    setText(
        "weatherStatus",
        "날씨 정보를 불러오는 중"
    );

    if (!navigator.geolocation) {

        setText(
            "weatherStatus",
            "위치 정보를 지원하지 않습니다."
        );

        setLoading(false);

        return;

    }

    navigator.geolocation.getCurrentPosition(

        (position) => {

            const lat = position.coords.latitude;
            const lng = position.coords.longitude;

            console.log("현재 위치 확인 성공");

            getWeather(lat, lng);

        },

        (error) => {

            console.error(
                "위치 확인 실패:",
                error.message
            );

            setText(
                "weatherStatus",
                "현재 위치를 확인할 수 없습니다."
            );

            setLoading(false);

        },

        {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 0
        }

    );

}


// =============================
// API 요청 함수
// =============================

async function fetchData(url) {

    const response = await fetch(url);

    const data = await response.json();

    if (!response.ok) {

        throw new Error(
            data.reason || response.status
        );

    }

    return data;

}


// =============================
// 날씨 API 요청
// =============================

async function getWeather(lat, lng) {

    const weatherURL =
        `https://api.open-meteo.com/v1/forecast` +
        `?latitude=${lat}` +
        `&longitude=${lng}` +
        `&current=temperature_2m,relative_humidity_2m,precipitation,pressure_msl,weather_code,is_day` +
        `&hourly=temperature_2m,snow_depth,visibility,uv_index` +
        `&daily=temperature_2m_max,temperature_2m_min` +
        `&timezone=auto` +
        `&forecast_days=2`;


    const marineURL =
        `https://marine-api.open-meteo.com/v1/marine` +
        `?latitude=${lat}` +
        `&longitude=${lng}` +
        `&current=wave_height` +
        `&timezone=auto`;


    try {

        const data = await fetchData(weatherURL);

        const current = data.current;
        const hourly = data.hourly;
        const daily = data.daily;


        // 현재 시간에 해당하는 시간별 데이터 찾기

        const currentHour =
            current.time.slice(0, 13) + ":00";

        const index =
            hourly.time.indexOf(currentHour);


        // 날씨 데이터 저장

        weatherData = {

            temperature: current.temperature_2m,

            humidity: current.relative_humidity_2m,

            precipitation: current.precipitation,

            pressure: current.pressure_msl,

            snowDepth:
                hourly.snow_depth?.[index] ?? null,

            visibility:
                hourly.visibility?.[index] ?? null,

            uvIndex:
                hourly.uv_index?.[index] ?? null,

            waveHeight: null,

            weatherCode: current.weather_code,

            isDay: current.is_day,

            maxTemp: daily.temperature_2m_max[0],

            minTemp: daily.temperature_2m_min[0],

            time: current.time

        };


        // 현재 날씨 출력

        renderWeather();


        // 시간대별 기온 그래프 출력

        renderHourlyChart(
            hourly,
            current.time,
            current.temperature_2m
        );


        // 파도 높이 API 요청

        try {

            const marineData =
                await fetchData(marineURL);

            weatherData.waveHeight =
                marineData.current?.wave_height ?? null;

        } catch (error) {

            console.warn(
                "파도 높이 요청 실패:",
                error.message
            );

        }


        // 파도 높이 화면 업데이트

        setText(
            "waveHeight",
            formatValue(weatherData.waveHeight, 1)
        );


        // 콘솔에서 데이터 확인

        console.log("날씨 API 요청 성공");

        console.table({

            "기온(°C)": weatherData.temperature,

            "습도(%)": weatherData.humidity,

            "강수량(mm)": weatherData.precipitation,

            "기압(hPa)": weatherData.pressure,

            "적설량(m)": weatherData.snowDepth,

            "가시거리(m)": weatherData.visibility,

            "UV 지수": weatherData.uvIndex,

            "파도 높이(m)": weatherData.waveHeight,

            "최고 기온": weatherData.maxTemp,

            "최저 기온": weatherData.minTemp

        });

        console.log(
            "전체 날씨 데이터:",
            weatherData
        );

    } catch (error) {

        console.error(
            "날씨 API 요청 실패:",
            error.message
        );

        setText(
            "weatherStatus",
            "날씨 정보를 불러오지 못했습니다."
        );

        if (!weatherData.time) {

            document.querySelector("#hourlyChart")
                .textContent = "기온 예보를 불러오지 못했습니다.";

        }

    } finally {

        setLoading(false);

    }

}


// =============================
// 날씨 코드 확인
// =============================

function getWeatherInfo(code, isDay) {

    if (code === 0) {

        return {
            text: "맑음",
            type: isDay ? "sun" : "moon"
        };

    }

    if (code === 1 || code === 2) {

        return {
            text: code === 1 ? "대체로 맑음" : "구름 조금",
            type: isDay ? "cloud-sun" : "cloud-moon"
        };

    }

    if (code === 3) {

        return {
            text: "흐림",
            type: "cloud"
        };

    }

    if ([45, 48].includes(code)) {

        return {
            text: "안개",
            type: "cloud-fog"
        };

    }

    if ([51, 53, 55, 56, 57].includes(code)) {

        return {
            text: "이슬비",
            type: "cloud-drizzle"
        };

    }

    if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {

        return {
            text: "비",
            type: "cloud-rain"
        };

    }

    if ([71, 73, 75, 77, 85, 86].includes(code)) {

        return {
            text: "눈",
            type: "cloud-snow"
        };

    }

    if ([95, 96, 99].includes(code)) {

        return {
            text: "뇌우",
            type: "cloud-lightning"
        };

    }

    return {
        text: "날씨 정보 없음",
        type: "cloud"
    };

}


// =============================
// 메인 날씨 아이콘 출력
// =============================

function renderWeatherIcon(type) {

    const weatherIcon =
        document.querySelector("#weatherIcon");


    // 해 SVG

    const sun = `

        <circle
            cx="77"
            cy="35"
            r="23"
            fill="#ffca62"
        />

        <g
            stroke="#ffca62"
            stroke-width="4"
            stroke-linecap="round"
        >

            <path d="
                M77 3 V7
                M77 63 V67
                M45 35 H41
                M109 35 H113
                M54 12 L50 8
                M100 58 L104 62
                M100 12 L104 8
                M54 58 L50 62
            "/>

        </g>

    `;


    // 달 SVG

    const moon = `

        <path
            d="M90 8
               A30 30 0 1 0 108 53
               A27 27 0 0 1 90 8"
            fill="#f5d98c"
        />

    `;


    // 구름 SVG

    const cloud = `

        <path
            d="M24 88
               C0 88 0 58 24 55
               C24 23 65 23 70 53
               C100 43 118 88 89 88 Z"
            fill="#c7d7e8"
        />

        <path
            d="M24 84
               C5 84 5 60 28 60
               C28 32 62 32 67 57
               C95 48 108 84 88 84 Z"
            fill="#e4edf6"
        />

    `;


    let graphic = "";


    switch (type) {

        case "sun":

            graphic = `
                <g transform="translate(-17 22)">
                    ${sun}
                </g>
            `;

            break;


        case "moon":

            graphic = `
                <g transform="translate(-20 25)">
                    ${moon}
                </g>
            `;

            break;


        case "cloud-sun":

            graphic = sun + cloud;

            break;


        case "cloud-moon":

            graphic = moon + cloud;

            break;


        case "cloud":

            graphic = cloud;

            break;


        case "cloud-rain":

        case "cloud-drizzle":

            graphic = cloud + `

                <g
                    stroke="#3984db"
                    stroke-width="4"
                    stroke-linecap="round"
                >

                    <path d="M30 95 L25 105"/>
                    <path d="M55 95 L50 105"/>
                    <path d="M80 95 L75 105"/>

                </g>

            `;

            break;


        case "cloud-snow":

            graphic = cloud + `

                <g fill="#8bc4ed">

                    <circle cx="30" cy="100" r="4"/>
                    <circle cx="55" cy="108" r="4"/>
                    <circle cx="80" cy="100" r="4"/>

                </g>

            `;

            break;


        case "cloud-fog":

            graphic = cloud + `

                <g
                    stroke="#94a3b8"
                    stroke-width="4"
                    stroke-linecap="round"
                >

                    <path d="M25 98 H95"/>
                    <path d="M35 109 H85"/>

                </g>

            `;

            break;


        case "cloud-lightning":

            graphic = cloud + `

                <path
                    d="M65 78 L45 100
                       H59 L49 120
                       L80 92 H65 Z"
                    fill="#ffca62"
                />

            `;

            break;


        default:

            graphic = cloud;

    }


    weatherIcon.innerHTML = `

        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 125 125"
            aria-hidden="true"
        >

            ${graphic}

        </svg>

    `;

}


// =============================
// 현재 날씨 화면 출력
// =============================

function renderWeather() {

    setText(
        "temperature",
        formatValue(weatherData.temperature, 0)
    );

    setText(
        "humidity",
        formatValue(weatherData.humidity, 0)
    );

    setText(
        "precipitation",
        formatValue(weatherData.precipitation, 1)
    );

    setText(
        "pressure",
        formatValue(weatherData.pressure, 0)
    );


    // 적설량 m → cm

    setText(
        "snowDepth",

        weatherData.snowDepth == null
            ? "--"
            : formatValue(
                weatherData.snowDepth * 100,
                1
            )
    );


    // 가시거리 m → km

    setText(
        "visibility",

        weatherData.visibility == null
            ? "--"
            : formatValue(
                weatherData.visibility / 1000,
                1
            )
    );


    setText(
        "uvIndex",
        formatValue(weatherData.uvIndex, 1)
    );

    setText(
        "waveHeight",
        formatValue(weatherData.waveHeight, 1)
    );

    setText(
        "maxTemp",
        formatValue(weatherData.maxTemp, 0)
    );

    setText(
        "minTemp",
        formatValue(weatherData.minTemp, 0)
    );


    // 날씨 상태 및 아이콘 변경

    const weatherInfo = getWeatherInfo(

        weatherData.weatherCode,

        weatherData.isDay

    );

    setText(
        "weatherStatus",
        weatherInfo.text
    );

    renderWeatherIcon(weatherInfo.type);


    // 업데이트 시간

    setText(

        "updateTime",

        "데이터 기준 시간 " +
        weatherData.time.replace("T", " ")

    );

}


// =============================
// 시간대별 기온 그래프
// =============================

function renderHourlyChart(
    hourly,
    currentTime,
    currentTemperature
) {

    const chart =
        document.querySelector("#hourlyChart");


    // 현재 시간 찾기

    const currentHour =
        currentTime.slice(0, 13) + ":00";

    const startIndex =
        hourly.time.indexOf(currentHour);


    if (startIndex === -1) {

        chart.textContent =
            "시간대별 기온 데이터가 없습니다.";

        return;

    }


    // 현재 기온부터 총 24개 데이터 저장

    const forecast = [];

    for (
        let i = startIndex;
        i < Math.min(
            startIndex + 24,
            hourly.time.length
        );
        i++
    ) {

        const hour =
            Number(hourly.time[i].slice(11, 13));

        forecast.push({

            time:
                i === startIndex
                    ? "현재"
                    : `${hour}시`,

            temperature:
                i === startIndex
                    ? currentTemperature
                    : hourly.temperature_2m[i]

        });

    }


    // 그래프 크기 설정

    const gap = 62;

    const paddingX = 30;

    const graphHeight = 190;

    const topY = 32;

    const bottomY = 140;

    const graphWidth =
        (forecast.length - 1) * gap +
        paddingX * 2;


    // 최고 및 최저 기온 계산

    const temperatures = forecast

        .map(item => item.temperature)

        .filter(value => Number.isFinite(value));


    if (temperatures.length === 0) {

        chart.textContent =
            "표시할 기온 데이터가 없습니다.";

        return;

    }


    const minTemperature =
        Math.min(...temperatures);

    const maxTemperature =
        Math.max(...temperatures);

    const range =
        maxTemperature - minTemperature;


    // 온도에 따라 그래프 좌표 계산

    const points = forecast.map((item, index) => {

        const x =
            paddingX + index * gap;

        let y = null;

        if (Number.isFinite(item.temperature)) {

            y = range === 0

                ? (topY + bottomY) / 2

                : bottomY -
                    (
                        (item.temperature - minTemperature)
                        / range
                    ) *
                    (bottomY - topY);

        }

        return {
            x,
            y,
            time: item.time,
            temperature: item.temperature
        };

    });


    // 누락된 데이터는 선을 끊어서 표시

    const segments = [];

    let segment = [];

    points.forEach(point => {

        if (point.y !== null) {

            segment.push(point);

        } else if (segment.length) {

            segments.push(segment);

            segment = [];

        }

    });

    if (segment.length) {
        segments.push(segment);
    }


    // 그래프 선 및 그라데이션 생성

    const graphLines = segments.map(group => {

        const linePoints = group

            .map(point => `${point.x},${point.y}`)

            .join(" ");


        const first = group[0];

        const last = group[group.length - 1];


        const areaPoints =

            `${first.x},${bottomY + 10} ` +

            linePoints +

            ` ${last.x},${bottomY + 10}`;


        return `

            <polygon
                points="${areaPoints}"
                fill="url(#temperatureGradient)"
            />

            <polyline
                points="${linePoints}"
                fill="none"
                stroke="#3984db"
                stroke-width="2.5"
                stroke-linecap="round"
                stroke-linejoin="round"
            />

        `;

    }).join("");


    // 온도 숫자, 점, 시간 표시

    const labels = points.map(point => {

        const temperatureLabel =

            point.y === null

                ? `

                    <text
                        x="${point.x}"
                        y="85"
                        text-anchor="middle"
                        font-size="13"
                        fill="#64748b"
                    >--</text>

                `

                : `

                    <circle
                        cx="${point.x}"
                        cy="${point.y}"
                        r="4"
                        fill="#ffffff"
                        stroke="#3984db"
                        stroke-width="2"
                    />

                    <text
                        x="${point.x}"
                        y="${point.y - 13}"
                        text-anchor="middle"
                        font-size="14"
                        font-weight="500"
                        fill="#172033"
                    >
                        ${Math.round(point.temperature)}°
                    </text>

                `;


        return `

            ${temperatureLabel}

            <text
                x="${point.x}"
                y="177"
                text-anchor="middle"
                font-size="13"
                fill="#64748b"
            >
                ${point.time}
            </text>

        `;

    }).join("");


    // 최종 SVG 그래프 출력

    chart.innerHTML = `

        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="${graphWidth}"
            height="${graphHeight}"
            viewBox="0 0 ${graphWidth} ${graphHeight}"
            role="img"
            aria-label="시간대별 기온 그래프"
        >

            <defs>

                <linearGradient
                    id="temperatureGradient"
                    x1="0%"
                    y1="0%"
                    x2="0%"
                    y2="100%"
                >

                    <stop
                        offset="0%"
                        stop-color="#60a5fa"
                        stop-opacity="0.25"
                    />

                    <stop
                        offset="100%"
                        stop-color="#60a5fa"
                        stop-opacity="0"
                    />

                </linearGradient>

            </defs>


            <!-- 그래프 배경 가이드라인 -->

            ${[35, 70, 105, 140].map(y => `

                <line
                    x1="0"
                    y1="${y}"
                    x2="${graphWidth}"
                    y2="${y}"
                    stroke="#e5e7eb"
                    stroke-width="1"
                    stroke-dasharray="4 5"
                />

            `).join("")}


            <!-- 기온 그래프 -->

            ${graphLines}


            <!-- 온도 및 시간 -->

            ${labels}

        </svg>

    `;


    // 그래프 스크롤 위치 초기화

    document.querySelector(".hourly-scroll")
        .scrollLeft = 0;


    // 콘솔 확인

    console.log("시간대별 기온 데이터");

    console.table(forecast);

}


// =============================
// 새로고침 버튼
// =============================

document.querySelector("#refreshBtn")

    .addEventListener("click", () => {

        getLocation();

    });


// =============================
// 페이지 접속 시 실행
// =============================

updateIcons();

getLocation();
// =============================
// 오늘의 내 기분
// =============================

const moodButtons =
    document.querySelectorAll(".mood-btn");

const moodMessage =
    document.querySelector("#moodMessage");


// =============================
// 기분별 안내 문구
// =============================

const moodMessages = {

    happy: "오늘은 햇살처럼 행복한 날!",

    good: "기분 좋은 하루를 보내고 있네요.",

    normal: "평온한 하루를 보내고 있네요.",

    sad: "오늘은 마음에 비가 내리는 날이네요.",

    angry: "잠시 여유를 가져보는 것도 좋아요."

};


// =============================
// 오늘 날짜 가져오기
// =============================

function getTodayDate() {

    const now = new Date();

    const year = now.getFullYear();

    const month =
        String(now.getMonth() + 1).padStart(2, "0");

    const day =
        String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;

}


// =============================
// 선택한 기분 화면에 표시
// =============================

function renderMood(selectedMood) {

    moodButtons.forEach(button => {

        const isSelected =
            button.dataset.mood === selectedMood;

        button.classList.toggle(
            "active",
            isSelected
        );

        button.setAttribute(
            "aria-pressed",
            String(isSelected)
        );

    });

    moodMessage.textContent =
        moodMessages[selectedMood] ||
        "오늘의 기분을 선택해 주세요.";

}


// =============================
// 기분 선택 및 저장
// =============================

moodButtons.forEach(button => {

    button.addEventListener("click", () => {

        const selectedMood =
            button.dataset.mood;


        // 선택한 기분 화면에 표시

        renderMood(selectedMood);


        // 저장할 데이터

        const moodData = {

            date: getTodayDate(),

            mood: selectedMood

        };


        // 브라우저에 저장

        try {

            localStorage.setItem(

                "todayMood",

                JSON.stringify(moodData)

            );

        } catch (error) {

            console.warn(
                "기분 저장 실패:",
                error.message
            );

        }


        // 콘솔에서 확인

        console.log(
            "오늘의 기분:",
            selectedMood
        );

        console.log(
            "기분 데이터:",
            moodData
        );

    });

});


// =============================
// 저장된 기분 불러오기
// =============================

function loadTodayMood() {

    try {

        const savedMood =
            localStorage.getItem("todayMood");


        // 저장된 데이터가 없을 경우

        if (!savedMood) {

            renderMood(null);

            return;

        }


        const moodData =
            JSON.parse(savedMood);


        // 오늘 날짜와 저장 날짜 비교

        if (

            moodData.date === getTodayDate() &&

            Object.prototype.hasOwnProperty.call(
                moodMessages,
                moodData.mood
            )

        ) {

            renderMood(moodData.mood);

        } else {

            // 날짜가 변경되면 기존 기분 초기화

            localStorage.removeItem("todayMood");

            renderMood(null);

        }

    } catch (error) {

        console.warn(
            "기분 불러오기 실패:",
            error.message
        );

        renderMood(null);

    }

}


// =============================
// 페이지 접속 시 실행
// =============================

loadTodayMood();


// 페이지에 다시 돌아왔을 때 날짜 확인

window.addEventListener("focus", loadTodayMood);