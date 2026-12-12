import { useEffect, useRef, useState } from 'react';

const FLAKE_COUNT = 150;  // how many snowflakes to spawn

export default function App() {
  // getting reference to canvasElement element
  const canvasElementReference = useRef(null);
  // for device permissions
  const [needsDevicePermission, setNeedsDevicePermission] = useState(
    typeof DeviceMotionEvent !== 'undefined' &&
      typeof DeviceMotionEvent.requestPermission === 'function'
  );

  // Store isolated shake acceleration + gentle gravity tilt
  const deviceMotion = useRef({
    shakenInXDirection: 0,
    shakenInYDirection: 0,
    tiltedInXDirection: 0,
    deviceLastGravityXValue: 0,
    deviceLastGravityYValue: 0,
    gravityInitialized: false,
  });

  // this is only run if the user needs to
  // to give permissions for collecting 
  // device motion
  const handleEnableMotion = async () => {
    try {
      const requestDeviceMotionPermission = await DeviceMotionEvent.requestPermission();
      if (requestDeviceMotionPermission === 'granted') {
        setNeedsDevicePermission(false);
      }
    } catch (err) {
      console.error('Motion permission denied:', err);
    }
  };

  useEffect(() => {
    const canvasElement = canvasElementReference.current;
    if (!canvasElement) return;
    const canvasObject = canvasElement.getContext('2d');
    let currentAnimationFrame;

    const resize = () => {
      canvasElement.width = window.innerWidth;
      canvasElement.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);  // if screen is resize get updated dimensions

    // 1. loading 'snowglobe_character' image
    const snowmanImg = new Image();
    snowmanImg.src = '/snowglobe_character/snowman-without-snow-svgrepo-com.svg'; // path of snowglobe character image
    let snowmanLoaded = false;
    snowmanImg.onload = () => {
      snowmanLoaded = true;
    };

    // Mobile Accelerometer Handler
    const handleDeviceMotion = (event) => {
      const deviceAccelerationIncludingGravity = event.accelerationIncludingGravity;  // for older devices (they include earth's gravity when shaken)
      const cleanDeviceAcceleration = event.acceleration; // for modern devices (they don't include earth's gravity when shaken)
      const currentDeviceMotion = deviceMotion.current;

      if (cleanDeviceAcceleration && (cleanDeviceAcceleration.x !== null || cleanDeviceAcceleration.y !== null)) {
        currentDeviceMotion.shakenInXDirection = cleanDeviceAcceleration.x || 0;
        currentDeviceMotion.shakenInYDirection = cleanDeviceAcceleration.y || 0;
      } else if (deviceAccelerationIncludingGravity && (deviceAccelerationIncludingGravity.x !== null || deviceAccelerationIncludingGravity.y !== null)) {
        const deviceGravityInXDirection = deviceAccelerationIncludingGravity.x || 0;
        const deviceGravityInYDirection = deviceAccelerationIncludingGravity.y || 0;
        if (!currentDeviceMotion.gravityInitialized) {
          currentDeviceMotion.deviceLastGravityXValue = deviceGravityInXDirection;
          currentDeviceMotion.deviceLastGravityYValue = deviceGravityInYDirection;
          currentDeviceMotion.gravityInitialized = true;
          return;
        }
        currentDeviceMotion.shakenInXDirection = deviceGravityInXDirection - currentDeviceMotion.deviceLastGravityXValue;
        currentDeviceMotion.shakenInYDirection = deviceGravityInYDirection - currentDeviceMotion.deviceLastGravityYValue;
        currentDeviceMotion.deviceLastGravityXValue = deviceGravityInXDirection;
        currentDeviceMotion.deviceLastGravityYValue = deviceGravityInYDirection;
      }

      if (deviceAccelerationIncludingGravity && deviceAccelerationIncludingGravity.x !== null) {
        currentDeviceMotion.tiltedInXDirection = Math.max(-1, Math.min(1, deviceAccelerationIncludingGravity.x / 9.8));
      }
    };
    // when user shakes device run handleDeviceMotion function
    window.addEventListener('devicemotion', handleDeviceMotion);

    // initializing snowflakes
    const snowglobeSnowflakes = Array.from({ length: FLAKE_COUNT }, () => {
      const snowflakeZPosition = Math.random(); // how far away the snowflake is away from the screen
      const snowflakeSize = 1.2 + snowflakeZPosition * 3.2;

      return {
        x: Math.random() * canvasElement.width, // snowflake x position
        y: canvasElement.height - snowflakeSize - Math.random() * 10, // snowflake y position
        snowflakeVelocityX: 0,  // snowflake's velocity in x direction
        snowflakeVelocityY: 0,  // snowflake's velocity in y direction
        snowflakeSize,  // radius of snowflake
        snowflakeOpacity: 0.35 + snowflakeZPosition * 0.65, // how see-through a snowflake is 
        snowflakeSinkSpeed: 0.005 + snowflakeZPosition * 0.012,  // how fast a snowflake falls down
        snowflakeDrag: 0.91 + snowflakeZPosition * 0.02, // how slow a snowflake falls down
        snowflakeTurbulence: 0.5 + Math.random() * 1.1,  // snowflake choas multiplier
        snowflakeSwayPosition: Math.random() * Math.PI * 2, // snowflake sway position when coming back down
        snowflakeSwaySpeed: 0.015 + Math.random() * 0.025,  // how fast a snowflake sways
      };
    });

    let lastScreenXPosition = window.screenX;
    let lastScreenYPosition = window.screenY;
    let waterTurbulence = 0;  // water chaos multiplier (0 = calm | 1 = crazy)
    let screenRefreshTimer = 0;

    const update = () => {
      screenRefreshTimer += 1;

      const browserWindowMovementX = window.screenX - lastScreenXPosition;
      const browserWindowMovementY = window.screenY - lastScreenYPosition;
      lastScreenXPosition = window.screenX;
      lastScreenYPosition = window.screenY;

      const currentDeviceMotion = deviceMotion.current;

      const mobileMovementX = Math.abs(currentDeviceMotion.shakenInXDirection) > 6.0 ? currentDeviceMotion.shakenInXDirection : 0;
      const mobileMovementY = Math.abs(currentDeviceMotion.shakenInYDirection) > 6.0 ? currentDeviceMotion.shakenInYDirection : 0;

      currentDeviceMotion.shakenInXDirection *= 0.65;
      currentDeviceMotion.shakenInYDirection *= 0.65;

      const screenWidth = canvasElement.width;
      const screenHeight = canvasElement.height;

      const browserWindowShakeSpeed = Math.hypot(browserWindowMovementX, browserWindowMovementY); // track how fast the browser window shook
      const mobileShakeSpeed = Math.hypot(mobileMovementX, mobileMovementY);  // track how fast the mobile device shook
      const totalShakeSpeed = browserWindowShakeSpeed * 0.4 + mobileShakeSpeed * 4.5; // get total between the mobile and browser window

      // shake speed sensitivity check (smaller number don't have to shake hard | larger number need to shake harder)
      if (totalShakeSpeed > 2.5) {
        // get minimum between 1 and waterTurbulence + totalShakeSpeed * 0.006
        waterTurbulence = Math.min(1, waterTurbulence + totalShakeSpeed * 0.006);
      }
      waterTurbulence *= 0.95; // how fast the snowglobe water calms down and starts pulling snowflakes down

      // Clear the canvasElement
      canvasObject.clearRect(0, 0, screenWidth, screenHeight);

      // 2. drawing snowman in canvasElement
      if (snowmanLoaded) {
        const characterWidth = Math.min(180, screenWidth * 0.4); // Adaptive size: max 180px, or 40% of screen width
        const characterHeight = characterWidth; // Keeps character aspect ratio
        const characterXPosition = screenWidth / 2 - characterWidth / 2; // Center character horizontally
        const characterYPosition = screenHeight - characterHeight; // Place character on bottom of the screen
        
        // add character to the canvas element
        canvasObject.drawImage(snowmanImg, characterXPosition, characterYPosition, characterWidth, characterHeight);
      }

      // 3. Update & Draw flakes
      for (let i = 0; i < snowglobeSnowflakes.length; i++) {
        const currentSnowflake = snowglobeSnowflakes[i];

        if (browserWindowShakeSpeed > 3) {
          currentSnowflake.snowflakeVelocityX += (-browserWindowMovementX * 0.05 + (Math.random() - 0.5) * browserWindowShakeSpeed * 0.1) * currentSnowflake.snowflakeTurbulence;
          currentSnowflake.snowflakeVelocityY += (-browserWindowMovementY * 0.05 + (Math.random() - 0.5) * browserWindowShakeSpeed * 0.1) * currentSnowflake.snowflakeTurbulence;
        }

        if (mobileShakeSpeed > 6.0) {
          const spreadX = (Math.random() - 0.5) * mobileShakeSpeed * 0.28;
          currentSnowflake.snowflakeVelocityX += spreadX * currentSnowflake.snowflakeTurbulence;

          // change this to quicken/slow down how fast flakes shoot to the top of the screen
          const snowflakeFloatSpeed = mobileShakeSpeed * 0.025; 
          currentSnowflake.snowflakeVelocityY -= snowflakeFloatSpeed * currentSnowflake.snowflakeTurbulence;
        }

        if (waterTurbulence > 0.02) {
          const heightRatio = currentSnowflake.y / screenHeight;
          currentSnowflake.snowflakeVelocityY -= waterTurbulence * 0.065 * heightRatio * currentSnowflake.snowflakeTurbulence;
          currentSnowflake.snowflakeVelocityX += (Math.random() - 0.5) * waterTurbulence * 0.22 * currentSnowflake.snowflakeTurbulence;
        }

        currentSnowflake.snowflakeVelocityY += currentSnowflake.snowflakeSinkSpeed;
        currentSnowflake.snowflakeVelocityX += -currentDeviceMotion.tiltedInXDirection * 0.012 + Math.sin(screenRefreshTimer * currentSnowflake.snowflakeSwaySpeed + currentSnowflake.snowflakeSwayPosition) * 0.015;

        currentSnowflake.snowflakeVelocityX *= currentSnowflake.snowflakeDrag;
        currentSnowflake.snowflakeVelocityY *= currentSnowflake.snowflakeDrag;

        currentSnowflake.x += currentSnowflake.snowflakeVelocityX;
        currentSnowflake.y += currentSnowflake.snowflakeVelocityY;

        const floor = screenHeight - currentSnowflake.snowflakeSize;
        if (currentSnowflake.y >= floor) {
          currentSnowflake.y = floor;
          currentSnowflake.snowflakeVelocityY = 0;
          currentSnowflake.snowflakeVelocityX *= 0.8;
        } else if (currentSnowflake.y < currentSnowflake.snowflakeSize) {
          currentSnowflake.y = currentSnowflake.snowflakeSize;
          currentSnowflake.snowflakeVelocityY *= -0.15;
        }

        if (currentSnowflake.x >= screenWidth - currentSnowflake.snowflakeSize) {
          currentSnowflake.x = screenWidth - currentSnowflake.snowflakeSize;
          currentSnowflake.snowflakeVelocityX *= -0.25;
        } else if (currentSnowflake.x < currentSnowflake.snowflakeSize) {
          currentSnowflake.x = currentSnowflake.snowflakeSize;
          currentSnowflake.snowflakeVelocityX *= -0.25;
        }

        canvasObject.beginPath(); // create new drawing of snowflake
        // draw new snowflake on updated x and y positions in the canvas
        canvasObject.arc(
          currentSnowflake.x, 
          currentSnowflake.y, 
          currentSnowflake.snowflakeSize, 
          0, 
          Math.PI * 2
        );
        // use these styles for snowflake
        canvasObject.fillStyle = `rgba(235, 245, 255, ${currentSnowflake.snowflakeOpacity})`;
        // draw the new snowflake in the canvas
        canvasObject.fill();
      }

      // refresh screen and run update again
      currentAnimationFrame = requestAnimationFrame(update);
    };

    // every time the device screen refreshes run the update function
    currentAnimationFrame = requestAnimationFrame(update);

    return () => {
      cancelAnimationFrame(currentAnimationFrame);
      window.removeEventListener('resize', resize);
      window.removeEventListener('devicemotion', handleDeviceMotion);
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasElementReference}
        style={{
          position: 'fixed',
          inset: 0,
          display: 'block',
          background: 'radial-gradient(circle at 50% 45%, #1c2b3d 0%, #090e17 100%)',
        }}
      />
      {needsDevicePermission && (
        <button
          onClick={handleEnableMotion}
          style={{
            position: 'fixed',
            bottom: '24px',
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '12px 24px',
            borderRadius: '999px',
            border: '1px solid rgba(255,255,255,0.3)',
            background: 'rgba(255,255,255,0.15)',
            color: 'snow',
            fontSize: '16px',
            backdropFilter: 'blur(8px)',
            cursor: 'pointer',
            zIndex: 10,
          }}
        >
          Tap to Enable Shake
        </button>
      )}
    </>
  );
}