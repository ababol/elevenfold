"""only a test of the kit and the pictures: plain sticks, no design"""
from pk import *
q = Prop(low=('base', 0, .60, 0), mid=('low', 0, 1.05, 0), top=('mid', 0, 1.45, 0), end=('top', 0, 1.745, 0)); q.bend(tube([(0, y, 0) for y in np.linspace(-.155, 1.745, 24)], list(np.linspace(.014, .004, 24)), WOODS['warm'], n=8, steps=24), 'base', 'low', 'mid', 'top', 'end'); q.save('test-rod', 3000)
q = Prop(); q.add(ball((0, 0, 0), (.03, .04, .03), '#c94a36')); q.save('test-float', 1500)
q = Prop(); q.add(tube([(0, -.10, 0), (0, .66, 0)], .006, WOODS['pale'], n=6, steps=2), ball((0, .60, 0), (.03, .035, .03), '#f4ead8')); q.save('test-stick', 1500)
